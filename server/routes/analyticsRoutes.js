import express from 'express';
import { asyncRoute, HttpError, rateLimit } from '../middleware/http.js';
import { readAnalyticsReport } from '../services/analyticsReport.js';
import { pageTypes, publicEvents, recordVisit } from '../services/visitAnalytics.js';
import { loadSession, requireRoles } from './accountRoutes.js';

const router = express.Router();
router.get('/reports', (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
}, loadSession, requireRoles('staff', 'admin'), asyncRoute(async (req, res) => {
  const { from, to } = req.query;
  res.json(await readAnalyticsReport({ from, to }));
}));

router.post('/events', rateLimit(600, 60_000), asyncRoute(async (req, res) => {
  const { visitId, event, page, attribution } = req.body || {};
  if (!publicEvents.has(event) || (event === 'page_view' && !pageTypes.has(page))) {
    throw new HttpError(400, 'Invalid analytics event.');
  }
  if (!await recordVisit(visitId, event, { page, attribution })) throw new HttpError(400, 'Invalid visit ID.');
  res.set('Cache-Control', 'no-store').status(204).end();
}));

export default router;
