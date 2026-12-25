import express from 'express';
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { User, Session, OtpChallenge, WishlistItem, CartItem } from '../models/Account.js';
import BuyerAnalytics from '../models/BuyerAnalytics.js';
import Product from '../models/Product.js';
import { asyncRoute, HttpError, rateLimit, requiredText, quantity } from '../middleware/http.js';
import { readAttribution, recordConversion } from '../services/visitAnalytics.js';
import { storeSignupAttribution } from '../services/analyticsRetention.js';
import { analyticsExpiry } from '../services/analyticsWindow.js';
import { verifyPassword, normalizeUsername, isLoginOnlyPhone } from '../services/password.js';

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
// Guest demo (0000000000, buyer only). OTP_ALLOW_GUEST_DEMO is the switch; the older
// OTP_ALLOW_LIVE_DEMO still turns it on too. Neither opens the demo staff/admin numbers on a live
// site any more: those work only in local development (canUseDemoRoles).
const allowsLiveDemo = () => process.env.OTP_ALLOW_LIVE_DEMO === 'true';
const allowsGuestDemo = () => allowsLiveDemo() || process.env.OTP_ALLOW_GUEST_DEMO === 'true';
// Temporary: buyers sign in with name + mobile number only (no SMS OTP) while SMS is not connected.
// Staff/admin/vendor numbers still need OTP, and such sessions cannot read past inquiries.
const allowsSignInWithoutOtp = () => process.env.SIGNIN_WITHOUT_OTP === 'true';
// Login codes go out on WhatsApp through bot3003 (OTP_WHATSAPP_URL + OTP_WHATSAPP_KEY), with the
// SMS webhook (OTP_WEBHOOK_URL + OTP_WEBHOOK_TOKEN) as the other option.
const whatsappReady = () => Boolean(process.env.OTP_WHATSAPP_URL && process.env.OTP_WHATSAPP_KEY);
const smsReady = () => Boolean(process.env.OTP_WEBHOOK_URL && process.env.OTP_WEBHOOK_TOKEN);
const codeDeliveryReady = () => whatsappReady() || smsReady();
// A cap on WhatsApp codes per hour for the whole site, so nobody can make the bot's number
// message hundreds of strangers (WhatsApp bans numbers that do that).
const whatsappSent = [];
function takeWhatsappSlot() {
  const limit = Number(process.env.OTP_WHATSAPP_HOURLY_LIMIT) || 60;
  const hourAgo = Date.now() - 60 * 60 * 1000;
  while (whatsappSent.length && whatsappSent[0] < hourAgo) whatsappSent.shift();
  if (whatsappSent.length >= limit) return false;
  whatsappSent.push(Date.now());
  return true;
}
async function sendWhatsappCode(phone, code) {
  if (!takeWhatsappSlot()) throw new Error('hourly WhatsApp limit reached');
  const response = await fetch(process.env.OTP_WHATSAPP_URL, {
    method: 'POST',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json', 'X-API-Key': process.env.OTP_WHATSAPP_KEY },
    body: JSON.stringify({
      number: `${phone.replace(/\D/g, '')}@s.whatsapp.net`,
      message: `*${code}* is your Chaman Knit login code.\nValid for 5 minutes. Do not share this code with anyone.\n\n*${code}* आपका चमन निट लॉगिन कोड है। 5 मिनट तक मान्य। यह कोड किसी को न बताएं।`,
    }),
    signal: AbortSignal.timeout(10000),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.success === false) throw new Error(`bot answered ${response.status}`);
  return { channel: 'whatsapp', ...(result.queued ? { queued: true } : {}) };
}
async function sendSmsCode(phone, code) {
  const response = await fetch(process.env.OTP_WEBHOOK_URL, {
    method: 'POST',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OTP_WEBHOOK_TOKEN}` },
    body: JSON.stringify({ phone, code }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`SMS provider answered ${response.status}`);
  return { channel: 'sms' };
}
async function deliverCode(phone, code) {
  if (whatsappReady()) {
    try {
      return await sendWhatsappCode(phone, code);
    } catch (error) {
      console.warn(`[otp] WhatsApp delivery to xxxxxx${phone.slice(-4)} failed: ${error.message}`);
      if (!smsReady()) throw error;
    }
  }
  return sendSmsCode(phone, code);
}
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
    // A disabled staff account keeps no access, even with a session that is still open.
    // A session opened without a code (quick sign-in) never carries staff/admin/vendor rights.
    const unprovenStaff = req.session?.verified === false && accountRole(account) !== 'buyer';
    if (account && !account.disabled && !unprovenStaff && (!isLocalRoleNumber(account.phone) || canUseDemoRoles(req))) req.user = account;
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
  if ((showsLocalTestCode() || allowsGuestDemo()) && /^(?:\+91)?0{10}$/.test(digits)) return DEMO_NUMBER;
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
const accountDisabled = () => new HttpError(403, 'This account is disabled. Please contact the admin.');

async function resolveLoginRole(phone, demo, requestedRole) {
  const account = demo || isLocalRoleNumber(phone) ? null : await User.findOne({ phone }).select('phone role disabled').lean();
  if (account?.disabled) throw accountDisabled();
  const role =phone === LOCAL_STAFF_NUMBER ? 'staff' : phone === LOCAL_ADMIN_NUMBER ? 'admin' : accountRole(account);
  // Older clients may still send a role. Treat it as an assertion, never an assignment.
  if (requestedRole !== undefined && (requestedRole === 'guest' ? 'buyer' : requestedRole) !== role) {
    throw roleMismatch();
  }
  return role;
}

function profile(account) {
  const { id, name, phone, verifiedAt, vendorId, demoExpiresAt, username } = account;
  return {
    id, name, phone: demoExpiresAt ? DEMO_NUMBER : isLoginOnlyPhone(phone) ? '' : phone, verifiedAt, role: accountRole(account), vendorId,
    ...(username ? { username } : {}),
    ...(demoExpiresAt ? { demo: true } : {}),
  };
}

async function openSession(req, res, user, { verified = true, duration = SESSION_MS } = {}) {
  const token = randomBytes(32).toString('hex');
  const previous = readToken(req);
  if (previous) await Session.deleteOne({ tokenHash: hash(previous) });
  await Session.create({ user: user._id, tokenHash: hash(token), expiresAt: new Date(Date.now() + duration), ...(verified ? {} : { verified: false }) });
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: duration });
}
export const authRoutes = express.Router();
authRoutes.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

authRoutes.post('/otp/request', rateLimit(12, 15 * 60 * 1000), asyncRoute(async (req, res) => {
  const number = phoneFrom(req);
  const demo = number === DEMO_NUMBER;
  const demoToken = demo ? readToken(req, DEMO_COOKIE) || randomBytes(32).toString('hex') : null;
  const phone = demo ? `demo:${hash(demoToken)}` : number;
  const role = await resolveLoginRole(phone, demo, req.body?.role);
  // The code is shown on screen only for the Guest demo and local testing; the demo staff/admin
  // numbers never get an on-screen code on a live site.
  const showCode = demo || showsLocalTestCode();
  if (!showCode && !codeDeliveryReady()) throw new HttpError(503, 'Code delivery is unavailable.');
  // While buyers sign in without a code, only staff/admin/vendor accounts are sent one.
  if (!showCode && role === 'buyer' && allowsSignInWithoutOtp()) {
    throw new HttpError(400, 'Sign in with your name and number, no code needed.');
  }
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
  let delivery = {};
  if (!showCode) {
    try {
      delivery = await deliverCode(phone, code);
    } catch {
      await OtpChallenge.deleteOne({ _id: challenge._id, digest: values.digest });
      throw new HttpError(502, 'Could not deliver the code. Try again.');
    }
  }
  if (demo) res.cookie(DEMO_COOKIE, demoToken, { ...cookieOptions(), maxAge: OTP_MS });
  res.status(202).json({ resendAfter: 30, ...delivery, ...(showCode ? { testCode: code } : {}) });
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
      $set: { name, verifiedAt: now, lastLoginAt: now, ...(localRole && { role }), ...(demo ? { demoExpiresAt: expiresAt } : {}) },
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

authRoutes.get('/session', loadSession, (req, res) => res.json({
  user: req.user ? { ...profile(req.user), phoneVerified: req.session?.verified !== false } : null,
  signin: { otp: !allowsSignInWithoutOtp(), channel: whatsappReady() ? 'whatsapp' : 'sms' },
}));

// Sign in with name + mobile number only (SIGNIN_WITHOUT_OTP=true). Buyers only.
authRoutes.post('/quick-signin', rateLimit(20, 15 * 60 * 1000), asyncRoute(async (req, res) => {
  if (!allowsSignInWithoutOtp()) throw new HttpError(404, 'Route not found.');
  const number = phoneFrom(req);
  if (number === DEMO_NUMBER || isLocalRoleNumber(number)) throw new HttpError(400, 'Enter a valid Indian mobile number.');
  const name = requiredText(req.body?.name, 'Name', 120);
  const existing = await User.findOne({ phone: number }).select('phone role').lean();
  // Staff, admin and vendor accounts are never opened without an OTP: 428 tells the
  // sign-in window to ask for a code instead (sent on WhatsApp).
  if (existing && accountRole(existing) !== 'buyer') {
    if (codeDeliveryReady()) throw new HttpError(428, 'This account needs a login code.');
    throw new HttpError(403, 'This number cannot sign in here. Please contact Chaman Knit on WhatsApp.');
  }
  const now = new Date();
  let result;
  try {
    result = await User.findOneAndUpdate(
      { phone: number, role: { $in: ['buyer', null] } },
      // $setOnInsert only for name/verifiedAt/role/otpVerified: someone typing an existing buyer's number must not rename that account.
      { $setOnInsert: { name, verifiedAt: now, role: 'buyer', otpVerified: false }, $set: { lastLoginAt: now } },
      { upsert: true, new: true, includeResultMetadata: true }
    );
  } catch (error) {
    if (error.code === 11000) throw roleMismatch();
    throw error;
  }
  const user = result.value;
  if (!user) throw roleMismatch();
  const token = randomBytes(32).toString('hex');
  const previous = readToken(req);
  if (previous) await Session.deleteOne({ tokenHash: hash(previous) });
  await Session.create({ user: user._id, tokenHash: hash(token), expiresAt: new Date(now.getTime() + SESSION_MS), verified: false });
  const event = result.lastErrorObject?.updatedExisting === false ? 'sign_up' : 'sign_in';
  if (event === 'sign_up') await storeSignupAttribution(user, readAttribution(req.body?.signupAttribution));
  await recordConversion(req.body?.visitId, event);
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: SESSION_MS })
    .json({ user: { ...profile(user), phoneVerified: false } });
}));

// Staff/admin sign-in with username + password. Admins set staff passwords on /staff/team;
// the first admin is made with scripts/setPassword.js. 5 wrong tries lock the account for 15 minutes.
const LOGIN_LOCK_AFTER = 5;
const LOGIN_LOCK_MS = 15 * 60 * 1000;
// 20 per 15 min per IP (staff often share the shop's one connection); the 5-try account lock stops guessing.
authRoutes.post('/password-login', rateLimit(20, 15 * 60 * 1000), asyncRoute(async (req, res) => {
  const username = normalizeUsername(req.body?.username);
  const password = req.body?.password;
  if (!username || username.length > 40 || typeof password !== 'string' || !password || password.length > 200) {
    throw new HttpError(400, 'Enter your username and password.');
  }
  const user = await User.findOne({ username }).select('+passwordHash');
  const correct = await verifyPassword(password, user?.passwordHash);
  const wrong = () => new HttpError(401, 'Wrong username or password.');
  if (!user || !user.passwordHash || accountRole(user) === 'buyer') throw wrong();
  const now = new Date();
  if (user.lockedUntil > now) throw new HttpError(429, 'Too many wrong tries. Try again in 15 minutes.');
  if (!correct) {
    const updated = await User.findOneAndUpdate({ _id: user._id }, { $inc: { failedLogins: 1 } }, { new: true });
    if (updated.failedLogins >= LOGIN_LOCK_AFTER) {
      await User.updateOne({ _id: user._id }, { $set: { lockedUntil: new Date(now.getTime() + LOGIN_LOCK_MS) }, $unset: { failedLogins: 1 } });
      console.warn(`[auth] ${username} locked for 15 minutes after ${LOGIN_LOCK_AFTER} wrong passwords`);
    }
    throw wrong();
  }
  if (user.disabled) throw accountDisabled();
  await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: now }, $unset: { failedLogins: 1, lockedUntil: 1 } });
  await openSession(req, res, user);
  console.info(`[auth] password sign-in: ${username} (${accountRole(user)})`);
  res.json({ user: profile(user) });
}));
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
