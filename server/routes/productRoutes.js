import express from 'express';
import { getProducts, getFacets, getProductById, getSuggestions, resolveProductPath } from '../controllers/productController.js';
import { asyncRoute } from '../middleware/http.js';
import { loadSession, requireUser } from './accountRoutes.js';

const router = express.Router();
const previewCollections = new Set(['homepage', 'trending', 'hot-deals']);

router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); }, loadSession);
router.get('/', (req, res, next) => {
  if (previewCollections.has(req.query.collection)) {
    res.set('Vary', 'Cookie');
    if (!req.user) res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    return next();
  }
  requireUser(req, res, next);
}, asyncRoute(getProducts));
router.get('/facets', requireUser, asyncRoute(getFacets));
router.get('/suggestions', requireUser, asyncRoute(getSuggestions));
router.get('/resolve', requireUser, asyncRoute(resolveProductPath));
router.get('/:id', requireUser, asyncRoute(getProductById));

export default router;
