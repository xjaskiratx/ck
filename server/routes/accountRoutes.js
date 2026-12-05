import express from 'express';
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { User, Session, OtpChallenge, WishlistItem, CartItem } from '../models/Account.js';
import BuyerAnalytics from '../models/BuyerAnalytics.js';
import Product from '../models/Product.js';
import { asyncRoute, HttpError, rateLimit, requiredText, quantity } from '../middleware/http.js';
import { readAttribution, recordConversion } from '../services/visitAnalytics.js';
import { storeSignupAttribution } from '../services/analyticsRetention.js';
import { analyticsExpiry } from '../services/analyticsWindow.js';

const COOKIE = 'ck_session';
const DEMO_COOKIE = 'ck_demo_otp';
const LOCAL_STAFF_NUMBER = '+911234567890';
const LOCAL_ADMIN_NUMBER = '+919876543210';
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
const showsLocalTestCode = () => process.env.NODE_ENV !== 'production' && process.env.OTP_ALLOW_TEST_CODE === 'true';
const allowsLiveDemo = () => process.env.OTP_ALLOW_LIVE_DEMO === 'true';
const localStaffMode = () => process.env.NODE_ENV === 'development' && showsLocalTestCode();
const loopbackHosts = new Set(['localhost', '127.0.0.1', '[::1]']);
const isLocalStaffRequest = (req) => localStaffMode() && loopbackHosts.has(req.hostname)
  && /^(?:127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/.test(req.socket.remoteAddress || '');
const canUseDemoRoles = (req) => isLocalStaffRequest(req);
const isLocalRoleNumber = (phone) => phone === LOCAL_STAFF_NUMBER || phone === LOCAL_ADMIN_NUMBER;
const accountRole = (account) => {
  if (localStaffMode()) {
    if (account?.phone === LOCAL_STAFF_NUMBER) return 'staff';
    if (account?.phone === LOCAL_ADMIN_NUMBER) return 'admin';
    return 'buyer';
  }
  return account?.role || 'buyer';
};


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
    const account = req.session?.user;
    if (!isLocalRoleNumber(account?.phone) || canUseDemoRoles(req)) req.user = account;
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
    if (!roles.includes(accountRole(req.user))) return next(new HttpError(403, 'Your account cannot perform this action.'));
    const accountId = req.get('X-Account-Id');
    if (accountId && accountId !== req.user.id) return next(new HttpError(409, 'Your session changed. Sign in again.'));
    next();
  };
}

function phoneFrom(req) {
  const digits = requiredText(req.body?.phone, 'Phone', 24).replace(/[\s()-]/g, '');
  if ((showsLocalTestCode() || allowsLiveDemo()) && /^(?:\+91)?0{10}$/.test(digits)) return DEMO_NUMBER;
  if (canUseDemoRoles(req) && /^(?:\+91)?1234567890$/.test(digits)) return LOCAL_STAFF_NUMBER;
  if (canUseDemoRoles(req) && /^(?:\+91)?9876543210$/.test(digits)) return LOCAL_ADMIN_NUMBER;
  if (!/^(?:\+91)?[6-9]\d{9}$/.test(digits)) throw new HttpError(400, 'Enter a valid Indian mobile number.');
  return `+91${digits.slice(-10)}`;
}

function digest(phone, role, code) {
  const secret = process.env.OTP_SECRET;
  if (!secret || secret.length < 32) throw new HttpError(503, 'Phone sign-in is unavailable.');
  return createHmac('sha256', secret).update(`${phone}:${role}:${code}`).digest('hex');
}

function timingSafeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  try {
    return timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
  } catch {
    return false;
  }
}

const roleMismatch = () => new HttpError(403, 'The account could not be verified. Request a new code.');

async function resolveLoginRole(phone, demo, requestedRole) {
  const account = demo || isLocalRoleNumber(phone) ? null : await User.findOne({ phone }).select('phone role').lean();
  const role = phone === LOCAL_STAFF_NUMBER ? 'staff' : phone === LOCAL_ADMIN_NUMBER ? 'admin' : accountRole(account);
  // Older clients may still send a role. Treat it as an assertion, never an assignment.
  if (requestedRole !== undefined && (requestedRole === 'guest' ? 'buyer' : requestedRole) !== role) {
    throw roleMismatch();
  }
  return role;
}

function profile(account) {
  const { id, name, phone, verifiedAt, vendorId, demoExpiresAt } = account;
  return {
    id, name, phone: demoExpiresAt ? DEMO_NUMBER : phone, verifiedAt, role: accountRole(account), vendorId,
    ...(demoExpiresAt ? { demo: true } : {}),
  };
}
export const authRoutes = express.Router();
authRoutes.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

authRoutes.post('/otp/request', rateLimit(12, 15 * 60 * 1000), asyncRoute(async (req, res) => {
  const number = phoneFrom(req);
  const demo = number === DEMO_NUMBER;
  const demoToken = demo ? readToken(req, DEMO_COOKIE) || randomBytes(32).toString('hex') : null;
  const phone = demo ? `demo:${hash(demoToken)}` : number;
  const role = await resolveLoginRole(phone, demo, req.body?.role);
  const webhook = process.env.OTP_WEBHOOK_URL;
  const showCode = demo || showsLocalTestCode();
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
  const number = phoneFrom(req);
  const demo = number === DEMO_NUMBER;
  const demoToken = demo ? readToken(req, DEMO_COOKIE) : null;
  if (demo && !demoToken) throw new HttpError(400, 'Request a new demo code in this browser.');
  const phone = demo ? `demo:${hash(demoToken)}` : number;
  const name = demo ? 'Demo Guest' : requiredText(req.body?.name, 'Name', 120);
  const code = requiredText(req.body?.code, 'Code', 6);
  if (!/^\d{6}$/.test(code)) throw new HttpError(400, 'Enter the six-digit code.');
  const role = await resolveLoginRole(phone, demo, req.body?.role);
  const now = new Date();
  const sessionDuration = demo ? DEMO_SESSION_MS : SESSION_MS;
  const expiresAt = new Date(now.getTime() + sessionDuration);
  const match = { phone, role, attempts: { $gt: 0 }, expiresAt: { $gt: now } };
  const candidate = digest(phone, role, code);
  const challenge = await OtpChallenge.findOneAndUpdate(
    match,
    { $inc: { attempts: -1 } },
    { new: false }
  ).lean();
  if (!challenge || !timingSafeEqualHex(challenge.digest, candidate)) {
    throw new HttpError(400, 'The code is invalid or expired.');
  }
  const consumed = await OtpChallenge.deleteOne({ _id: challenge._id });
  if (consumed.deletedCount !== 1) {
    throw new HttpError(400, 'The code is invalid or expired.');
  }
  const localRole = isLocalRoleNumber(phone) && canUseDemoRoles(req);
  const roleFilter = localStaffMode() ? {} : role === 'buyer' ? { role: { $in: ['buyer', null] } } : { role };
  let result;
  try {
    result = await User.findOneAndUpdate({ phone, ...roleFilter }, {
      $set: { name, verifiedAt: now, ...(localRole && { role }), ...(demo ? { demoExpiresAt: expiresAt } : {}) },
    }, { upsert: role === 'buyer' || localRole, new: true, includeResultMetadata: true });
  } catch (error) {
    if (error.code === 11000) throw roleMismatch();
    throw error;
  }
  const user = result.value;
  if (!user) throw roleMismatch();
  const token = randomBytes(32).toString('hex');
  const previous = readToken(req);
  if (previous) await Session.deleteOne({ tokenHash: hash(previous) });
  await Session.create({ user: user._id, tokenHash: hash(token), expiresAt });
  if (!demo && role === 'buyer') {
    const event = result.lastErrorObject?.updatedExisting === false ? 'sign_up' : 'sign_in';
    if (event === 'sign_up') await storeSignupAttribution(user, readAttribution(req.body?.signupAttribution));
    await recordConversion(req.body?.visitId, event);
  }
  if (demo) res.clearCookie(DEMO_COOKIE, cookieOptions());
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: sessionDuration }).json({ user: profile(user) });
}));

authRoutes.get('/session', loadSession, (req, res) => res.json({ user: req.user ? profile(req.user) : null }));
authRoutes.post('/logout', loadSession, asyncRoute(async (req, res) => {
  if (req.session) await req.session.deleteOne();
  res.clearCookie(COOKIE, cookieOptions()).status(204).end();
}));

const BUYER_TYPES = new Set(['manufacturer', 'retailer', 'wholesaler']);
const BUDGET_RANGES = new Set(['below_75k', '75k_125k', '125k_175k', '175k_225k', 'above_225k']);

authRoutes.get('/buyer-profile', loadSession, requireRoles('buyer'), asyncRoute(async (req, res) => {
  const analytics = await BuyerAnalytics.findById(req.user._id).select('buyerProfile').lean();
  const bp = analytics?.buyerProfile;
  res.json({
    submitted: Boolean(bp?.businessType && bp?.budgetRange),
    buyerProfile: bp || null,
  });
}));

authRoutes.put('/buyer-profile', loadSession, requireRoles('buyer'), asyncRoute(async (req, res) => {
  const name = requiredText(req.body?.name, 'Name', 120);
  const businessType = requiredText(req.body?.businessType, 'Business type', 40).toLowerCase();
  if (!BUYER_TYPES.has(businessType)) throw new HttpError(400, 'Select a valid business type.');
  const budgetRange = requiredText(req.body?.budgetRange, 'Budget range', 40);
  if (!BUDGET_RANGES.has(budgetRange)) throw new HttpError(400, 'Select a valid budget range.');
  const rawCategories = Array.isArray(req.body?.interestedCategories) ? req.body.interestedCategories : [];
  const interestedCategories = [...new Set(
    rawCategories.map((entry) => (typeof entry === 'string' ? entry.trim() : '')).filter((entry) => entry && entry.length <= 80)
  )].slice(0, 20);
  if (!interestedCategories.length) throw new HttpError(400, 'Select at least one category.');

  const now = new Date();
  const buyerProfile = { businessType, interestedCategories, budgetRange };
  await User.updateOne({ _id: req.user._id }, { $set: { name } });
  if (!req.user.demoExpiresAt) {
    const baseDate = req.user.createdAt instanceof Date ? req.user.createdAt : now;
    await BuyerAnalytics.updateOne(
      { _id: req.user._id },
      {
        $setOnInsert: { recordedAt: baseDate, expiresAt: analyticsExpiry(baseDate) },
        $set: {
          'buyerProfile.businessType': businessType,
          'buyerProfile.interestedCategories': interestedCategories,
          'buyerProfile.budgetRange': budgetRange,
        },
      },
      { upsert: true, runValidators: true }
    );
  }
  res.json({ name, buyerProfile });
}));

export function savedItemRoutes(kind) {
  const cart = kind === 'cart';
  const Model = cart ? CartItem : WishlistItem;
  const router = express.Router();
  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  }, loadSession, requireRoles('buyer', 'admin'));
  router.get('/', asyncRoute(async (req, res) => {
    const items = await Model.find({ user: req.user._id }).select('productId quantity -_id').sort('-createdAt').limit(200).lean();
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
    if (!await Model.exists(filter) && await Model.countDocuments({ user: req.user._id }) >= 200) {
      throw new HttpError(400, `You can save up to 200 items in your ${cart ? 'inquiry bag' : 'wishlist'}.`);
    }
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
