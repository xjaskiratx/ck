import express from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import { User } from '../models/Account.js';
import { Vendor, Brand, CatalogueCategory, CATALOGUE_AUDIENCES } from '../models/CatalogueOwnership.js';
import { asyncRoute, HttpError, requiredText } from '../middleware/http.js';
import { invalidateFacetsCache } from '../controllers/productController.js';
import { loadSession, requireRoles } from './accountRoutes.js';

const router = express.Router();
const adminOnly = requireRoles('admin');
const keyOf = (name) => name.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ');
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'brand';
const ownProductFields = '+vendorId +brandId +categoryId';

router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); }, loadSession, requireRoles('vendor', 'admin'));
router.use((req, res, next) => {
  if (req.user.role === 'vendor' && !req.user.vendorId) return next(new HttpError(403, 'Your vendor account has no catalogue assigned.'));
  next();
});

function objectId(value, label) {
  if (!mongoose.isObjectIdOrHexString(value)) throw new HttpError(400, `Invalid ${label}.`);
  return value;
}

function owned(req) {
  return req.user.role === 'vendor' ? { vendorId: req.user.vendorId } : {};
}

function optionalText(value, label, max) {
  return value === '' ? '' : requiredText(value, label, max);
}

function description(body) {
  return optionalText(body?.description ?? '', 'Description', 2000);
}

async function findRecord(model, id, filter, label) {
  const row = await model.findOne({ ...filter, _id: objectId(id, label) }).lean();
  if (!row) throw new HttpError(404, `${label} not found.`);
  return row;
}

function list(model, scope, fields) {
  return asyncRoute(async (req, res) => {
    const filter = scope(req);
    if (req.query.before !== undefined) filter._id = { $lt: objectId(req.query.before, 'page cursor') };
    const query = model.find(filter).sort({ _id: -1 }).limit(51);
    if (fields) query.select(fields);
    const rows = await query.lean();
    res.json({ items: rows.slice(0, 50), nextCursor: rows.length > 50 ? String(rows[49]._id) : null });
  });
}

function metadataPatch(model, scope, label) {
  return asyncRoute(async (req, res) => {
    if (req.body?.description === undefined) throw new HttpError(400, 'Provide a description.');
    const row = await model.findOneAndUpdate(
      { ...scope(req), _id: objectId(req.params.id, label) },
      { $set: { description: description(req.body) } },
      { new: true, runValidators: true }
    ).lean();
    if (!row) throw new HttpError(404, `${label} not found.`);
    res.json(row);
  });
}

router.get('/vendors', adminOnly, list(Vendor, () => ({})));
router.post('/vendors', adminOnly, asyncRoute(async (req, res) => {
  const name = requiredText(req.body?.name, 'Vendor name', 120);
  res.status(201).json(await Vendor.create({ name, key: keyOf(name), description: description(req.body) }));
}));
router.patch('/vendors/:id', adminOnly, metadataPatch(Vendor, () => ({}), 'Vendor'));
router.delete('/vendors/:id', adminOnly, asyncRoute(async (req, res) => {
  const vendorId = objectId(req.params.id, 'Vendor');
  const [hasBrands, hasCategories, hasProducts] = await Promise.all([
    Brand.exists({ vendorId }),
    CatalogueCategory.exists({ vendorId }),
    Product.exists({ vendorId }),
  ]);
  if (hasBrands || hasCategories || hasProducts) {
    throw new HttpError(409, 'Remove this vendor’s brands, categories, and products before deleting the vendor.');
  }
  const deleted = await Vendor.findOneAndDelete({ _id: vendorId }).lean();
  if (!deleted) throw new HttpError(404, 'Vendor not found.');
  await User.updateMany({ vendorId: deleted._id }, { $unset: { vendorId: 1 } });
  res.status(204).end();
}));
router.put('/vendors/:id/account', adminOnly, asyncRoute(async (req, res) => {
  const vendor = await findRecord(Vendor, req.params.id, {}, 'Vendor');
  const phone = requiredText(req.body?.phone, 'Phone number', 13);
  if (!/^\+91[6-9]\d{9}$/.test(phone)) throw new HttpError(400, 'Use a verified phone number in +91 format.');
  const account = await User.findOneAndUpdate({ phone, role: 'vendor' }, { $set: { vendorId: vendor._id } }, { new: true })
    .select('name phone role vendorId').lean();
  if (!account) throw new HttpError(404, 'Verified vendor account not found.');
  res.json(account);
}));

router.get('/brands', list(Brand, owned));
router.post('/brands', asyncRoute(async (req, res) => {
  const vendor = await findRecord(Vendor, req.user.role === 'vendor' ? req.user.vendorId : req.body?.vendorId, {}, 'Vendor');
  const name = requiredText(req.body?.name, 'Brand name', 120);
  res.status(201).json(await Brand.create({ vendorId: vendor._id, name, key: keyOf(name), description: description(req.body) }));
}));
router.patch('/brands/:id', metadataPatch(Brand, owned, 'Brand'));
router.delete('/brands/:id', adminOnly, asyncRoute(async (req, res) => {
  const brandId = objectId(req.params.id, 'Brand');
  const [hasCategories, hasProducts] = await Promise.all([
    CatalogueCategory.exists({ brandId }),
    Product.exists({ brandId }),
  ]);
  if (hasCategories || hasProducts) {
    throw new HttpError(409, 'Remove this brand’s categories and products before deleting the brand.');
  }
  const deleted = await Brand.findOneAndDelete({ _id: brandId }).lean();
  if (!deleted) throw new HttpError(404, 'Brand not found.');
  res.status(204).end();
}));

function categoryScope(req) {
  const filter = owned(req);
  if (req.query.brandId !== undefined) filter.brandId = objectId(req.query.brandId, 'brand');
  return filter;
}

router.get('/categories', list(CatalogueCategory, categoryScope));
router.post('/categories', asyncRoute(async (req, res) => {
  const brand = await findRecord(Brand, req.body?.brandId, owned(req), 'Brand');
  const name = requiredText(req.body?.name, 'Category name', 120);
  const audience = req.body?.audience;
  if (!CATALOGUE_AUDIENCES.includes(audience)) throw new HttpError(400, 'Choose Men, Women or Kids.');
  const parent = req.body?.parentId ? await findRecord(
    CatalogueCategory, req.body.parentId, { brandId: brand._id, audience }, 'Parent category'
  ) : null;
  const category = await CatalogueCategory.create({
    vendorId: brand.vendorId, brandId: brand._id, parentId: parent?._id,
    audience, name, key: keyOf(name), description: description(req.body),
  });
  res.status(201).json(category);
}));
router.patch('/categories/:id', metadataPatch(CatalogueCategory, owned, 'Category'));
router.delete('/categories/:id', adminOnly, asyncRoute(async (req, res) => {
  const categoryId = objectId(req.params.id, 'Category');
  const [hasChildren, hasProducts] = await Promise.all([
    CatalogueCategory.exists({ parentId: categoryId }),
    Product.exists({ categoryId }),
  ]);
  if (hasChildren || hasProducts) {
    throw new HttpError(409, 'Remove subcategories and products from this category before deleting it.');
  }
  const deleted = await CatalogueCategory.findOneAndDelete({ _id: categoryId }).lean();
  if (!deleted) throw new HttpError(404, 'Category not found.');
  res.status(204).end();
}));

const textLimits = {
  title: 200, artNo: 100, desc: 2000, img: 1000, comp: 200, gauge: 200, moq: 120,
  lead: 120, size: 120, pcsInSet: 80, colour: 200, fabric: 120, season: 80, weather: 80,
  priceLabel: 120, remarks: 1000, gender: 40,
};

function assertSafeImageUrl(value, label) {
  if (!value) return '';
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return value;
  } catch {
    // Fall through to error
  }
  throw new HttpError(400, `${label} must be an http(s) URL or root-relative path.`);
}

function productData(req) {
  const body = req.body || {};
  const data = {};
  for (const [field, limit] of Object.entries(textLimits)) {
    if (body[field] === undefined) continue;
    const val = field === 'title' ? requiredText(body[field], field, limit) : optionalText(body[field], field, limit);
    data[field] = field === 'img' ? assertSafeImageUrl(val, 'Image URL') : val;
  }
  if (req.user.role === 'admin') {
    for (const field of ['brand', 'category', 'categoryName', 'rawCategory']) {
      if (body[field] === undefined) continue;
      data[field] = optionalText(body[field], field, 120);
    }
  }
  for (const field of ['rate', 'rateMax']) {
    if (body[field] === undefined) continue;
    if (body[field] === '') {
      data[field] = '';
      continue;
    }
    if (typeof body[field] !== 'string' || !/^\d{1,9}(\.\d{1,2})?$/.test(body[field])) {
      throw new HttpError(400, `${field} must be a non-negative INR amount.`);
    }
    data[field] = body[field];
  }
  for (const field of ['sizes', 'images', 'colours']) {
    if (body[field] === undefined) continue;
    if (!Array.isArray(body[field]) || body[field].length > 30) throw new HttpError(400, `Invalid ${field}.`);
    data[field] = body[field].map((value) => {
      const text = requiredText(value, field, field === 'images' ? 1000 : 80);
      return field === 'images' ? assertSafeImageUrl(text, 'Image URL') : text;
    });
  }
  if (body.priceTiers !== undefined) {
    if (!Array.isArray(body.priceTiers) || body.priceTiers.length > 10) throw new HttpError(400, 'Invalid priceTiers.');
    data.priceTiers = body.priceTiers.map((tier) => ({
      label: requiredText(tier?.label, 'Price label', 60),
      value: requiredText(tier?.value, 'Price value', 60),
    }));
  }
  if (req.user.role === 'admin') {
    for (const field of ['homepageRank', 'trendingRank', 'hotDealRank', 'cutoutPrice']) {
      if (body[field] === undefined) continue;
      if (!Number.isFinite(body[field]) || body[field] < 0) throw new HttpError(400, `Invalid ${field}.`);
      data[field] = body[field];
    }
  }
  return data;
}

async function productPlacement(req, id) {
  const category = await findRecord(CatalogueCategory, id, owned(req), 'Category');
  const brand = await findRecord(Brand, category.brandId, { vendorId: category.vendorId }, 'Brand');
  return {
    vendorId: brand.vendorId, brandId: brand._id, categoryId: category._id,
    brand: brand.name, category: category.audience, categoryName: category.name,
  };
}

router.get('/products', list(Product, (req) => {
  const scope = categoryScope(req);
  if (req.query.categoryId !== undefined) scope.categoryId = objectId(req.query.categoryId, 'category');
  if (req.query.q !== undefined) {
    const value = requiredText(req.query.q, 'Search', 120);
    const literal = new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    scope.$or = ['id', 'title', 'brand', 'artNo'].map((field) => ({ [field]: literal }));
  }
  return scope;
}, ownProductFields));

router.post('/products', asyncRoute(async (req, res) => {
  const data = productData(req);
  requiredText(data.title, 'Title', 200);
  const placement = await productPlacement(req, req.body?.categoryId);
  const id = `ck-${new mongoose.Types.ObjectId()}`;
  const url = `/${slug(placement.brand)}/${placement.category}/${id}`;
  const created = await Product.create({ ...data, ...placement, id, url });
  invalidateFacetsCache();
  res.status(201).json(created);
}));

router.patch('/products/:id', asyncRoute(async (req, res) => {
  const id = requiredText(req.params.id, 'Product ID', 120);
  const data = productData(req);
  if (req.body?.categoryId !== undefined) Object.assign(data, await productPlacement(req, req.body.categoryId));
  if (!Object.keys(data).length) throw new HttpError(400, 'Provide product changes.');
  const product = await Product.findOneAndUpdate(
    { ...owned(req), id }, { $set: data }, { new: true, runValidators: true }
  ).select(ownProductFields).lean();
  if (!product) throw new HttpError(404, 'Product not found.');
  invalidateFacetsCache();
  res.json(product);
}));
router.delete('/products/:id', adminOnly, asyncRoute(async (req, res) => {
  const id = requiredText(req.params.id, 'Product ID', 120);
  const deleted = await Product.findOneAndDelete({ id }).lean();
  if (!deleted) throw new HttpError(404, 'Product not found.');
  invalidateFacetsCache();
  res.status(204).end();
}));

router.use((error, req, res, next) => {
  if (error.code === 11000) return next(new HttpError(409, 'This catalogue name or identifier is already in use.'));
  next(error);
});

export default router;
