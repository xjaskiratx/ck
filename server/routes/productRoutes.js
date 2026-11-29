import express from 'express';
import { getProducts, getFacets, getProductById, getSuggestions, resolveProductPath } from '../controllers/productController.js';
import { asyncRoute } from '../middleware/http.js';

const router = express.Router();

router.get('/', asyncRoute(getProducts));
router.get('/facets', asyncRoute(getFacets));
router.get('/suggestions', asyncRoute(getSuggestions));
router.get('/resolve', asyncRoute(resolveProductPath));
router.get('/:id', asyncRoute(getProductById));

export default router;
