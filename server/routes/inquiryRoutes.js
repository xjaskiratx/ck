import express from 'express';
import { createInquiry, listInquiries } from '../controllers/inquiryController.js';
import { loadSession, requireRoles } from './accountRoutes.js';
import { asyncRoute, rateLimit } from '../middleware/http.js';

const router = express.Router();

router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); }, loadSession, requireRoles('buyer'));
router.post('/', rateLimit(20, 15 * 60 * 1000), asyncRoute(createInquiry));
router.get('/', asyncRoute(listInquiries));

export default router;
