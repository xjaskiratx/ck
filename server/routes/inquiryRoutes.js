import express from 'express';
import { createInquiry, listInquiries } from '../controllers/inquiryController.js';
import { loadSession, requireRoles } from './accountRoutes.js';
import { asyncRoute, HttpError, rateLimit } from '../middleware/http.js';

const router = express.Router();

router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); }, loadSession, requireRoles('buyer'));
router.post('/', rateLimit(20, 15 * 60 * 1000), asyncRoute((req, res) => {
  if (req.user.demoExpiresAt) throw new HttpError(403, 'Demo accounts cannot submit live inquiries.');
  return createInquiry(req, res);
}));
router.get('/', asyncRoute(listInquiries));

export default router;
