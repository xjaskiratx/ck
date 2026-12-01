import express from 'express';
import { createHash, createHmac, randomBytes, randomInt } from 'node:crypto';
import { User, Session, OtpChallenge, WishlistItem, CartItem } from '../models/Account.js';
import Product from '../models/Product.js';
import { asyncRoute, HttpError, rateLimit, requiredText, quantity } from '../middleware/http.js';

const COOKIE = 'ck_session';
const DEMO_COOKIE = 'ck_demo_otp';
const DEMO_NUMBER = '+910000000000';
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const DEMO_SESSION_MS = 24 * 60 * 60 * 1000;
const OTP_MS = 5 * 60 * 1000;
const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/api',
});
const hash = (token) => createHash('sha256').update(token).digest('hex');

function readToken(req, cookie = COOKIE) {
  const entry = req.headers.cookie?.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${cookie}=`));
  const token = entry?.slice(cookie.length + 1);
  return /^[a-f0-9]{64}$/.test(token || '') ? token : null;
}

export const loadSession = asyncRoute(async (req, res, next) => {
  const token = readToken(req);
  if (token) {
    req.session = await Session.findOne({ tokenHash: hash(token), expiresAt: { $gt: new Date() } }).populate('user');
    req.user = req.session?.user;
  }
  next();
});

export function requireUser(req, res, next) {
  if (!req.user) return next(new HttpError(401, 'Sign in to continue.'));
  next();
}

export function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(new HttpError(401, 'Sign in to continue.'));
    if (!roles.includes(req.user.role || 'buyer')) return next(new HttpError(403, 'Your account cannot perform this action.'));
    const accountId = req.get('X-Account-Id');
    if (accountId && accountId !== req.user.id) return next(new HttpError(409, 'Your session changed. Sign in again.'));
    next();
  };
}

function phoneFrom(body) {
  const digits = requiredText(body?.phone, 'Phone', 24).replace(/[\s()-]/g, '');
  if (process.env.OTP_ALLOW_LIVE_DEMO === 'true' && /^(?:\+91)?0{10}$/.test(digits)) return DEMO_NUMBER;
  if (!/^(?:\+91)?[6-9]\d{9}$/.test(digits)) throw new HttpError(400, 'Enter a valid Indian mobile number.');
  return `+91${digits.slice(-10)}`;
}

function digest(phone, role, code) {
  const secret = process.env.OTP_SECRET;
  if (!secret || secret.length < 32) throw new HttpError(503, 'Phone sign-in is unavailable.');
  return createHmac('sha256', secret).update(`${phone}:${role}:${code}`).digest('hex');
}

function loginRole(value = 'guest') {
  if (value === 'guest') return 'buyer';
  if (['staff', 'vendor', 'admin'].includes(value)) return value;
  throw new HttpError(400, 'Select a valid account type.');
}

const roleMismatch = () => new HttpError(403, 'This phone number is not registered for the selected account type.');

const profile = ({ id, name, phone, verifiedAt, role, vendorId, demoExpiresAt }) => ({
  id, name, phone: demoExpiresAt ? DEMO_NUMBER : phone, verifiedAt, role, vendorId,
  ...(demoExpiresAt ? { demo: true } : {}),
});
export const authRoutes = express.Router();
authRoutes.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

authRoutes.post('/otp/request', rateLimit(12, 15 * 60 * 1000), asyncRoute(async (req, res) => {
  const number = phoneFrom(req.body);
  const role = loginRole(req.body?.role);
  const demo = number === DEMO_NUMBER;
  const demoToken = demo ? readToken(req, DEMO_COOKIE) || randomBytes(32).toString('hex') : null;
  const phone = demo ? `demo:${hash(demoToken)}` : number;
  const account = demo ? null : await User.findOne({ phone }).select('role').lean();
  if ((account?.role || 'buyer') !== role) throw roleMismatch();
  const webhook = process.env.OTP_WEBHOOK_URL;
  const showCode = demo || (process.env.NODE_ENV !== 'production' && process.env.OTP_ALLOW_TEST_CODE === 'true');
  if (!showCode && (!webhook || !process.env.OTP_WEBHOOK_TOKEN)) throw new HttpError(503, 'SMS delivery is unavailable.');
  const code = String(randomInt(100000, 1000000));
  const now = Date.now();
  const values = {
    role,
    digest: digest(phone, role, code),
    attempts: 5,
    resendAt: new Date(now + 30000),
    expiresAt: new Date(now + OTP_MS),
  };
  let challenge;
  try {
    challenge = await OtpChallenge.findOneAndUpdate(
      { phone, resendAt: { $lte: new Date(now) } },
      { $set: values },
      { upsert: true, new: true }
    );
  } catch (error) {
    if (error.code === 11000) throw new HttpError(429, 'Wait 30 seconds before requesting another code.');
    throw error;
  }
  if (!showCode) {
    try {
      const response = await fetch(webhook, {
        method: 'POST',
        redirect: 'error',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OTP_WEBHOOK_TOKEN}` },
        body: JSON.stringify({ phone, code }),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error('SMS provider rejected the request.');
    } catch {
      await OtpChallenge.deleteOne({ _id: challenge._id, digest: values.digest });
      throw new HttpError(502, 'Could not deliver the code. Try again.');
    }
  }
  if (demo) res.cookie(DEMO_COOKIE, demoToken, { ...cookieOptions(), maxAge: OTP_MS });
  res.status(202).json({ resendAfter: 30, ...(showCode ? { testCode: code } : {}) });
}));

authRoutes.post('/otp/verify', rateLimit(40, 15 * 60 * 1000), asyncRoute(async (req, res) => {
  const number = phoneFrom(req.body);
  const role = loginRole(req.body?.role);
  const demo = number === DEMO_NUMBER;
  const demoToken = demo ? readToken(req, DEMO_COOKIE) : null;
  if (demo && role !== 'buyer') throw roleMismatch();
  if (demo && !demoToken) throw new HttpError(400, 'Request a new demo code in this browser.');
  const phone = demo ? `demo:${hash(demoToken)}` : number;
  const name = demo ? 'Demo Guest' : requiredText(req.body?.name, 'Name', 120);
  const code = requiredText(req.body?.code, 'Code', 6);
  if (!/^\d{6}$/.test(code)) throw new HttpError(400, 'Enter the six-digit code.');
  const now = new Date();
  const sessionDuration = demo ? DEMO_SESSION_MS : SESSION_MS;
  const expiresAt = new Date(now.getTime() + sessionDuration);
  const match = { phone, role, attempts: { $gt: 0 }, expiresAt: { $gt: now } };
  const candidate = digest(phone, role, code);
  if (!await OtpChallenge.findOneAndDelete({ ...match, digest: candidate })) {
    await OtpChallenge.updateOne({ ...match, digest: { $ne: candidate } }, { $inc: { attempts: -1 } });
    throw new HttpError(400, 'The code is invalid or expired.');
  }
  const roleFilter = role === 'buyer' ? { $or: [{ role }, { role: { $exists: false } }] } : { role };
  let user;
  try {
    user = await User.findOneAndUpdate({ phone, ...roleFilter }, {
      $set: { name, role, verifiedAt: now, ...(demo ? { demoExpiresAt: expiresAt } : {}) },
    }, { upsert: role === 'buyer', new: true });
  } catch (error) {
    if (error.code === 11000) throw roleMismatch();
    throw error;
  }
  if (!user) throw roleMismatch();
  const token = randomBytes(32).toString('hex');
  const previous = readToken(req);
  if (previous) await Session.deleteOne({ tokenHash: hash(previous) });
  await Session.create({ user: user._id, tokenHash: hash(token), expiresAt });
  if (demo) res.clearCookie(DEMO_COOKIE, cookieOptions());
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: sessionDuration }).json({ user: profile(user) });
}));

authRoutes.get('/session', loadSession, (req, res) => res.json({ user: req.user ? profile(req.user) : null }));
authRoutes.post('/logout', loadSession, asyncRoute(async (req, res) => {
  if (req.session) await req.session.deleteOne();
  res.clearCookie(COOKIE, cookieOptions()).status(204).end();
}));

export function savedItemRoutes(kind) {
  const cart = kind === 'cart';
  const Model = cart ? CartItem : WishlistItem;
  const router = express.Router();
  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  }, loadSession, requireRoles('buyer'));
  router.get('/', asyncRoute(async (req, res) => {
    const items = await Model.find({ user: req.user._id }).select('productId quantity -_id').sort('-createdAt').lean();
    if (req.query.include !== 'product') return res.json(items);
    const products = await Product.find({ id: { $in: items.map(({ productId }) => productId) } }).select('-__v').lean();
    const byId = new Map(products.map((product) => [product.id, product]));
    res.json(items.flatMap((item) => {
      const product = byId.get(item.productId);
      return product ? [{ ...product, ...(cart ? { quantity: item.quantity } : {}) }] : [];
    }));
  }));
  router.put('/:id', asyncRoute(async (req, res) => {
    const productId = requiredText(req.params.id, 'Product ID', 120);
    if (!await Product.exists({ id: productId })) throw new HttpError(404, 'Product not found.');
    const filter = { user: req.user._id, productId };
    const update = cart
      ? { [req.body?.merge === true ? '$max' : '$set']: { quantity: quantity(req.body?.quantity) } }
      : { $setOnInsert: filter };
    if (req.user.demoExpiresAt) update.$setOnInsert = { ...update.$setOnInsert, demoExpiresAt: req.user.demoExpiresAt };
    await Model.updateOne(filter, update, { upsert: true, runValidators: true });
    res.status(204).end();
  }));
  router.delete('/:id', asyncRoute(async (req, res) => {
    await Model.deleteOne({ user: req.user._id, productId: req.params.id });
    res.status(204).end();
  }));
  return router;
}
