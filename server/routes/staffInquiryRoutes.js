import express from 'express';
import mongoose from 'mongoose';
import Inquiry from '../models/Inquiry.js';
import { reference } from '../controllers/inquiryController.js';
import { asyncRoute, HttpError, requiredText } from '../middleware/http.js';
import { loadSession, requireRoles } from './accountRoutes.js';

const allowedTransitions = {
  pending: ['reviewed'],
  reviewed: ['quoted'],
  quoted: ['quoted', 'samples_dispatched'],
  samples_dispatched: [],
};
const fields = 'buyer items status quote revision createdAt updatedAt';
const serialize = (row) => ({ ...row, revision: row.revision ?? 0, reference: reference(row._id) });
const router = express.Router();

function parseCalendarDate(value) {
  if (value === undefined) return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new HttpError(400, 'Use a valid calendar date.');
  }
  const utc = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(utc.getTime()) || utc.toISOString().slice(0, 10) !== value) {
    throw new HttpError(400, 'Use a valid calendar date.');
  }
  return new Date(`${value}T00:00:00+05:30`);
}

router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); }, loadSession, requireRoles('staff', 'admin'));

router.get('/', asyncRoute(async (req, res) => {
  const { status, before, q, from, to } = req.query;
  if ((status !== undefined && (typeof status !== 'string' || !Object.hasOwn(allowedTransitions, status))) ||
      (before !== undefined && !mongoose.isObjectIdOrHexString(before))) {
    throw new HttpError(400, 'Invalid queue filter.');
  }
  // Staff can inspect their own historical submissions only. All other
  // filters, including exact reference matches, intersect this scope.
  const filter = req.user.role === 'admin' ? {} : { user: req.user._id };
  const start = parseCalendarDate(from);
  const end = parseCalendarDate(to);
  if (start && end && start > end) throw new HttpError(400, 'The end date must be on or after the start date.');
  if (start || end) {
    filter.createdAt = {
      ...(start ? { $gte: start } : {}),
      ...(end ? { $lt: new Date(end.getTime() + 24 * 60 * 60 * 1000) } : {}),
    };
  }
  if (status) filter.status = status;
  if (before) filter._id = { $lt: before };
  if (q !== undefined) {
    const search = requiredText(q, 'Inquiry search', 120);
    const id = search.replace(/^rfq-/i, '');
    if (mongoose.isObjectIdOrHexString(id)) {
      if (before && id.toLowerCase() >= before.toLowerCase()) return res.json({ items: [], nextCursor: null });
      filter._id = id;
    } else {
      const literal = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = ['buyer.company', 'buyer.name', 'buyer.email', 'items.title', 'items.id']
        .map((field) => ({ [field]: literal }));
    }
  }
  const rows = await Inquiry.find(filter).select(fields).sort({ _id: -1 }).limit(21).lean();
  res.json({
    items: rows.slice(0, 20).map(serialize),
    nextCursor: rows.length > 20 ? String(rows[19]._id) : null,
  });
}));

router.patch('/:id', requireRoles('admin'), asyncRoute(async (req, res) => {
  const { id } = req.params;
  const { status, revision, quote } = req.body || {};
  if (!mongoose.isObjectIdOrHexString(id) || !Number.isSafeInteger(revision) || revision < 0 ||
      typeof status !== 'string' || !Object.hasOwn(allowedTransitions, status)) {
    throw new HttpError(400, 'Invalid inquiry update.');
  }
  const current = await Inquiry.findById(id).select('status revision').lean();
  if (!current) throw new HttpError(404, 'Inquiry not found.');
  if ((current.revision ?? 0) !== revision) throw new HttpError(409, 'This inquiry changed. Refresh the queue and try again.');
  if (!allowedTransitions[current.status]?.includes(status)) {
    throw new HttpError(409, 'This status change is unavailable.');
  }
  const at = new Date();
  const changes = { status };
  const event = { staff: req.user._id, status, at };
  if (status === 'quoted') {
    if (!Number.isSafeInteger(quote?.totalPaise) || quote.totalPaise <= 0 ||
        typeof quote.terms !== 'string' || quote.terms.trim().length > 2000) {
      throw new HttpError(400, 'Enter a positive quote total and up to 2,000 characters of terms.');
    }
    changes.quote = { totalPaise: quote.totalPaise, terms: quote.terms.trim(), issuedAt: at };
    event.quoteTotalPaise = quote.totalPaise;
  }
  const revisionFilter = revision === 0 ? { $in: [null, 0] } : revision;
  const updated = await Inquiry.findOneAndUpdate(
    { _id: id, revision: revisionFilter, status: current.status },
    { $set: changes, $inc: { revision: 1 }, $push: { staffUpdates: event } },
    { new: true, runValidators: true }
  ).select(fields).lean();
  if (!updated) throw new HttpError(409, 'This inquiry changed. Refresh the queue and try again.');
  res.json(serialize(updated));
}));

export default router;
