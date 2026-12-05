import mongoose from 'mongoose';
import Product from '../models/Product.js';
import { HttpError, requiredText } from '../middleware/http.js';

function literalSearch(value, label = 'Search', max = 120) {
  return new RegExp(requiredText(value, label, max).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
}

function productSearch(literal) {
  return ['title', 'brand', 'artNo', 'desc', 'categoryName', 'rawCategory', 'category', 'comp', 'gauge', 'fabric']
    .map((field) => ({ [field]: literal }));
}

const catalogueWeather = { $ifNull: ['$weather', '$season', ''] };
const catalogueSubcategory = {
  $let: {
    vars: { title: { $ifNull: ['$title', ''] }, brand: { $ifNull: ['$brand', ''] } },
    in: {
      $ifNull: ['$categoryName', '$rawCategory', {
        $trim: {
          input: {
            $let: {
              vars: {
                label: {
                  $cond: [
                    { $eq: [{ $indexOfCP: [{ $toLower: '$$title' }, { $toLower: '$$brand' }] }, 0] },
                    { $substrCP: ['$$title', { $strLenCP: '$$brand' }, { $strLenCP: '$$title' }] },
                    '$$title',
                  ],
                },
              },
              in: {
                $let: {
                  vars: { suffix: { $regexFind: { input: '$$label', regex: /\s*\(Art\./i } } },
                  in: { $cond: ['$$suffix', { $substrCP: ['$$label', 0, '$$suffix.idx'] }, '$$label'] },
                },
              },
            },
          },
        },
      }],
    },
  },
};

export async function getProducts(req, res) {
  const filter = {};
  let sort = { id: 1, _id: 1 };
  if (req.query.collection !== undefined) {
    const placement = new Map([
      ['homepage', 'homepageRank'], ['trending', 'trendingRank'], ['hot-deals', 'hotDealRank'],
    ]).get(req.query.collection);
    if (!placement) throw new HttpError(400, 'Unknown catalogue collection.');
    filter[placement] = { $gt: 0 };
    sort = { [placement]: 1, ...sort };
  }
  for (const key of ['category', 'brand', 'season', 'categoryName']) {
    if (req.query[key] !== undefined) filter[key] = requiredText(req.query[key], key, 120);
  }
  const derivedFilters = [];
  if (req.query.subcategory !== undefined) {
    derivedFilters.push({ $eq: [catalogueSubcategory, { $literal: requiredText(req.query.subcategory, 'Subcategory', 120) }] });
  }
  if (req.query.weather !== undefined) {
    derivedFilters.push({ $eq: [catalogueWeather, { $literal: requiredText(req.query.weather, 'Weather', 120) }] });
  }
  if (derivedFilters.length) filter.$expr = { $and: derivedFilters };
  if (req.query.q !== undefined) {
    filter.$or = productSearch(literalSearch(req.query.q));
  }
  const limit = Number(req.query.limit ?? 24);
  const page = Number(req.query.page ?? 1);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isInteger(page) || page < 1 || page > 10000) {
    throw new HttpError(400, 'Invalid page or limit.');
  }
  const [items, total] = await Promise.all([
    Product.find(filter).select(req.user ? '-__v' : 'id productId artNo title brand category categoryName img url -_id')
      .sort(sort).skip((page - 1) * limit).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);
  res.set({ 'X-Total-Count': String(total), 'X-Page': String(page), 'X-Page-Size': String(limit) }).json(items);
}

export async function getSuggestions(req, res) {
  const literal = literalSearch(req.query.q);
  const [products, brands] = await Promise.all([
    Product.find({ $or: productSearch(literal) }).sort('id').limit(6)
      .select('id title brand artNo img category comp gauge url -_id').lean(),
    Product.distinct('brand', { brand: literal }),
  ]);
  res.json({ products, brands: brands.sort().slice(0, 4) });
}

let facetsCache = null;
let facetsCacheExpiresAt = 0;
let facetsInFlight = null;

export function invalidateFacetsCache() {
  facetsCache = null;
  facetsCacheExpiresAt = 0;
}

export async function getFacets(req, res) {
  const now = Date.now();
  if (facetsCache && now < facetsCacheExpiresAt) {
    return res.set('Cache-Control', 'private, max-age=60').json(facetsCache);
  }
  if (!facetsInFlight) {
    const fields = ['category', 'brand', 'season', 'categoryName'];
    facetsInFlight = Promise.all([
      Promise.all(fields.map((field) => Product.distinct(field))),
      Product.aggregate([{
        $group: {
          _id: '$category',
          subcategories: { $addToSet: catalogueSubcategory },
          weather: { $addToSet: catalogueWeather },
        },
      }]),
    ]).then(([values, groups]) => {
      facetsCache = {
        ...Object.fromEntries(fields.map((field, index) => [field, values[index].filter(Boolean).sort()])),
        subcategories: Object.fromEntries(groups.map((group) => [group._id, group.subcategories.filter(Boolean).sort()])),
        weather: [...new Set(groups.flatMap((group) => group.weather).filter(Boolean))].sort(),
      };
      facetsCacheExpiresAt = Date.now() + 60_000;
      return facetsCache;
    }).finally(() => {
      facetsInFlight = null;
    });
  }
  const result = await facetsInFlight;
  res.set('Cache-Control', 'private, max-age=60').json(result);
}

export async function getProductById(req, res) {
  const id = requiredText(req.params.id, 'Product ID', 120);
  const identifiers = [{ id: id.toLowerCase() }, { productId: id.replace(/^ck-/i, '') }];
  if (mongoose.isObjectIdOrHexString(id)) identifiers.push({ _id: id });
  const primary = await Product.findOne({ $or: identifiers }).select('-__v').lean();
  const escaped = literalSearch(id).source;
  const product = primary || await Product.findOne({ artNo: new RegExp(`^${escaped}$`, 'i') }).sort('id').select('-__v').lean();
  if (!product) throw new HttpError(404, 'Product not found.');
  res.json(product);
}

const slug = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export async function resolveProductPath(req, res) {
  const path = requiredText(req.query.path, 'Product path', 300);
  const parts = path.split('/').filter(Boolean);
  if (parts.length !== 3) throw new HttpError(404, 'Product not found.');
  const [brand, category, article] = parts.map(slug);
  const exact = await Product.findOne({ url: `/${brand}/${category}/${article}` }).select('-__v').lean();
  if (exact) return res.json(exact);
  const id = article.match(/-(ck-\d+)$/)?.[1];
  if (id) {
    const byId = await Product.findOne({ id }).select('-__v').lean();
    if (!byId) throw new HttpError(404, 'Product not found.');
    return res.json(byId);
  }
  const candidates = await Product.find({ category }).sort('id').select('id brand artNo productId -_id').lean();
  const match = candidates.find((product) =>
    slug(product.brand) === brand && slug(product.artNo || product.productId || product.id) === article
  );
  if (!match) throw new HttpError(404, 'Product not found.');
  const product = await Product.findOne({ id: match.id }).select('-__v').lean();
  if (!product) throw new HttpError(404, 'Product not found.');
  res.json(product);
}
