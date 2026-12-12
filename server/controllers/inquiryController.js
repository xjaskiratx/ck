import { createHash } from 'node:crypto';
import mongoose from 'mongoose';
import Inquiry from '../models/Inquiry.js';
import Product from '../models/Product.js';
import { HttpError, requiredText, quantity } from '../middleware/http.js';
import { recordConversion } from '../services/visitAnalytics.js';

const hash = (value) => createHash('sha256').update(value).digest('hex');
export const reference = (id) => `RFQ-${String(id).toUpperCase()}`;

function receipt(inquiry) {
  return { inquiryId: inquiry.id, reference: reference(inquiry.id), status: inquiry.status };
}

export async function createInquiry(req, res) {
  const owner = req.user._id;
  const key = req.get('Idempotency-Key');
  if (key !== undefined && !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(key)) {
    throw new HttpError(400, 'Invalid inquiry submission key.');
  }
  const { buyer, items } = req.body || {};
  const name = requiredText(buyer?.name, 'Buyer name', 120);
  const company = requiredText(buyer?.company, 'Company', 160);
  const email = requiredText(buyer?.email, 'Email', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Enter a valid email address.');
  const notes = buyer?.notes ? requiredText(buyer.notes, 'Notes', 2000) : '';
  if (!Array.isArray(items) || !items.length || items.length > 100) {
    throw new HttpError(400, 'Select between 1 and 100 items.');
  }
  const order = items.map((item) => ({
    id: requiredText(item?.id, 'Product ID', 120),
    quantity: quantity(item?.quantity),
  }));
  const buyerDetails = { name, company, email, notes };
  const submissionKey = key ? hash(`${req.user.id}:${key.toLowerCase()}`) : null;
  const submissionHash = key ? hash(JSON.stringify({ buyer: buyerDetails, items: order })) : null;
  const findOriginal = () => Inquiry.findOne({ submissionKey, user: owner }).select('+submissionHash');
  const sendOriginal = (original) => {
    if (original.submissionHash !== submissionHash) {
      throw new HttpError(409, 'This submission key belongs to a different inquiry.');
    }
    return res.status(200).json(receipt(original));
  };
  if (submissionKey) {
    const original = await findOriginal();
    if (original) return sendOriginal(original);
  }

  const products = await Product.find({ id: { $in: order.map(({ id }) => id) } }).lean();
  const byId = new Map(products.map((product) => [product.id, product]));
  const lines = order.map(({ id, quantity }) => {
    const product = byId.get(id);
    if (!product) throw new HttpError(400, 'An inquiry item is no longer in the catalogue.');
    return { id, quantity, title: product.title, category: product.category, moq: product.moq };
  });
  try {
    const inquiry = await Inquiry.create({
      buyer: buyerDetails,
      items: lines,
      user: owner,
      ...(submissionKey ? { submissionKey, submissionHash } : {}),
    });
    await recordConversion(req.get('X-Visit-Id'), 'inquiry_submit');
    return res.status(201).json(receipt(inquiry));
  } catch (error) {
    if (submissionKey && error.code === 11000) {
      const original = await findOriginal();
      if (original) return sendOriginal(original);
    }
    throw error;
  }
}

export async function listInquiries(req, res) {
  const limit = Number(req.query.limit ?? 100);
  const { before } = req.query;
  if (!Number.isInteger(limit) || limit < 1 || limit > 100 ||
      (before !== undefined && !mongoose.isObjectIdOrHexString(before))) {
    throw new HttpError(400, 'Invalid inquiry history page.');
  }
  const filter = { user: req.user._id };
  if (before) filter._id = { $lt: before };
  // Signed in without OTP (number not proven): only inquiries sent since this sign-in, never
  // the account's older history, so typing someone else's number shows nothing of theirs.
  if (req.session?.verified === false) {
    const since = mongoose.Types.ObjectId.createFromTime(Math.floor(req.session._id.getTimestamp().getTime() / 1000));
    filter._id = { ...(filter._id || {}), $gte: since };
  }
  const rows = await Inquiry.find(filter)
    .select('buyer items status quote createdAt updatedAt').sort({ _id: -1 }).limit(limit).lean();
  res.json(rows.map((row) => ({ ...row, reference: reference(row._id) })));
}
