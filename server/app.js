import express from 'express';
import cors from 'cors';
import { randomUUID } from 'node:crypto';
import productRoutes from './routes/productRoutes.js';
import inquiryRoutes from './routes/inquiryRoutes.js';
import staffInquiryRoutes from './routes/staffInquiryRoutes.js';
import catalogueManagementRoutes from './routes/catalogueManagementRoutes.js';
import staffAccountRoutes from './routes/staffAccountRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import assistantRoutes from './routes/assistantRoutes.js';
import { authRoutes, savedItemRoutes } from './routes/accountRoutes.js';
import { errorHandler, HttpError } from './middleware/http.js';
import { isDatabaseReady } from './config/db.js';

export function createApp() {
  const app = express();
  // One proxy sits in front: Caddy on this machine (which replaces X-Forwarded-For) or Vercel's edge.
  // Take the visitor IP from that one hop, so rate limits are per visitor.
  app.set('trust proxy', 1);
  const origins = new Set(
    (process.env.CLIENT_URL || 'http://localhost:3001,http://127.0.0.1:3001')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean)
  );
  for (const host of [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL]) {
    if (host) origins.add(`https://${host.replace(/^https?:\/\//, '')}`);
  }
  app.disable('x-powered-by');
  app.use('/api', (req, res, next) => {
    req.id = randomUUID();
    res.set({
      'X-Request-Id': req.id,
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    });
    if (req.headers.origin && !origins.has(req.headers.origin)) return next(new HttpError(403, 'Origin not allowed.'));
    next();
  });
  app.use('/api', cors({ origin: [...origins], credentials: true, exposedHeaders: ['X-Total-Count', 'X-Page', 'X-Page-Size'] }));
  app.use('/api', express.json({ limit: '64kb' }));
  app.get('/api/health', (req, res) => {
    const ready = isDatabaseReady();
    res.set('Cache-Control', 'no-store').status(ready ? 200 : 503).json({ status: ready ? 'healthy' : 'unavailable' });
  });
  app.use('/api', (req, res, next) => {
    if (!isDatabaseReady()) return next(new HttpError(503, 'Database unavailable.'));
    next();
  });
  app.use('/api/products', productRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/assistant', assistantRoutes);
  app.use('/api/inquiries', inquiryRoutes);
  app.use('/api/staff/inquiries', staffInquiryRoutes);
  app.use('/api/manage/catalogue', catalogueManagementRoutes);
  app.use('/api/manage/staff', staffAccountRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/wishlist', savedItemRoutes('wishlist'));
  app.use('/api/cart', savedItemRoutes('cart'));
  app.use('/api', (req, res, next) => next(new HttpError(404, 'Route not found.')));
  app.use(errorHandler);
  return app;
}
