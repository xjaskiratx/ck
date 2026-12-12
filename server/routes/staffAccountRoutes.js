import express from 'express';
import mongoose from 'mongoose';
import { User, Session } from '../models/Account.js';
import { asyncRoute, HttpError, rateLimit } from '../middleware/http.js';
import { loadSession, requireRoles } from './accountRoutes.js';
import {
  hashPassword, passwordProblem, normalizeUsername, USERNAME_PATTERN, loginOnlyPhone, isLoginOnlyPhone,
} from '../services/password.js';

// Admin-only: create staff accounts, set or reset their passwords, edit them, and switch them
// off or on (page /staff/team). Admin accounts are listed but changed only with scripts/setPassword.js.
const router = express.Router();
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); }, loadSession, requireRoles('admin'));

const view = (user) => ({
  id: String(user._id),
  name: user.name,
  username: user.username || '',
  phone: isLoginOnlyPhone(user.phone) ? '' : user.phone,
  role: user.role,
  disabled: Boolean(user.disabled),
  hasPassword: Boolean(user.passwordHash),
  lastLoginAt: user.lastLoginAt || null,
  createdAt: user.createdAt || null,
});

function nameFrom(value) {
  const name = typeof value === 'string' ? value.trim() : '';
  if (name.length < 2 || name.length > 120) throw new HttpError(400, 'Enter a name (2-120 characters).');
  return name;
}
function usernameFrom(value) {
  const username = normalizeUsername(value);
  if (!USERNAME_PATTERN.test(username)) {
    throw new HttpError(400, 'Username: 3-40 characters, small letters, numbers, dot, dash or underscore.');
  }
  return username;
}
// '' means no mobile number.
function mobileFrom(value) {
  const digits = typeof value === 'string' ? value.replace(/[\s()+-]/g, '') : '';
  if (!digits) return '';
  if (!/^(?:91)?[6-9]\d{9}$/.test(digits)) throw new HttpError(400, 'Enter a valid Indian mobile number, or leave it empty.');
  return `+91${digits.slice(-10)}`;
}
function checkPassword(password) {
  const problem = passwordProblem(password);
  if (problem) throw new HttpError(400, problem);
}
const usernameTaken = () => new HttpError(409, 'This username is already taken.');
const audit = (req, text) => console.info(`[staff] ${req.user.username || `xxxxxx${String(req.user.phone).slice(-4)}`}: ${text}`);

router.get('/', asyncRoute(async (req, res) => {
  const users = await User.find({ role: { $in: ['admin', 'staff'] } }).select('+passwordHash').sort({ role: 1, createdAt: 1 }).lean();
  res.json(users.map(view));
}));

router.post('/', rateLimit(30, 15 * 60 * 1000), asyncRoute(async (req, res) => {
  const body = req.body || {};
  const name = nameFrom(body.name);
  const username = usernameFrom(body.username);
  checkPassword(body.password);
  const phone = mobileFrom(body.phone);
  if (await User.exists({ username })) throw usernameTaken();
  const passwordHash = await hashPassword(body.password);
  let user = phone ? await User.findOne({ phone }) : null;
  if (user && user.role !== 'buyer') throw new HttpError(409, 'This mobile number already belongs to a staff, admin or vendor account.');
  try {
    if (user) {
      // A customer account with this number becomes the staff account. Its old sessions are closed,
      // so nobody who signed in with just the number keeps a session that now has staff rights.
      user.set({ name, username, passwordHash, role: 'staff', vendorId: undefined, disabled: undefined, otpVerified: undefined });
      await user.save();
      await Session.deleteMany({ user: user._id });
    } else {
      user = await User.create({ phone: phone || loginOnlyPhone(username), name, username, passwordHash, role: 'staff', verifiedAt: new Date() });
    }
  } catch (error) {
    if (error.code === 11000) throw usernameTaken();
    throw error;
  }
  audit(req, `created staff ${username}`);
  res.status(201).json(view(user.toObject()));
}));

router.patch('/:id', rateLimit(60, 15 * 60 * 1000), asyncRoute(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'Staff account not found.');
  const user = await User.findById(req.params.id).select('+passwordHash');
  // Only staff accounts are changed here; admins are changed with scripts/setPassword.js.
  if (!user || user.role !== 'staff') throw new HttpError(404, 'Staff account not found.');
  const body = req.body || {};
  const changed = [];
  let closeSessions = false;
  if (body.name !== undefined) {
    const name = nameFrom(body.name);
    if (name !== user.name) { user.name = name; changed.push('name'); }
  }
  if (body.username !== undefined) {
    const username = usernameFrom(body.username);
    if (username !== user.username) {
      if (await User.exists({ username, _id: { $ne: user._id } })) throw usernameTaken();
      if (isLoginOnlyPhone(user.phone)) user.phone = loginOnlyPhone(username);
      user.username = username;
      changed.push('username');
    }
  }
  if (body.phone !== undefined) {
    const phone = mobileFrom(body.phone);
    if (phone && phone !== user.phone) {
      if (await User.exists({ phone, _id: { $ne: user._id } })) throw new HttpError(409, 'This mobile number is already used by another account.');
      user.phone = phone;
      changed.push('mobile');
    } else if (!phone && !isLoginOnlyPhone(user.phone)) {
      if (!user.username) throw new HttpError(400, 'Give this account a username before removing its mobile number.');
      user.phone = loginOnlyPhone(user.username);
      changed.push('mobile removed');
    }
  }
  if (typeof body.password === 'string' && body.password !== '') {
    checkPassword(body.password);
    user.passwordHash = await hashPassword(body.password);
    user.failedLogins = undefined;
    user.lockedUntil = undefined;
    closeSessions = true;
    changed.push('password');
  }
  if (body.disabled !== undefined) {
    const disabled = body.disabled === true;
    if (disabled !== Boolean(user.disabled)) {
      user.disabled = disabled || undefined;
      if (disabled) closeSessions = true;
      changed.push(disabled ? 'disabled' : 'enabled');
    }
  }
  if (!user.passwordHash && isLoginOnlyPhone(user.phone)) {
    throw new HttpError(400, 'The account needs a password or a mobile number to sign in.');
  }
  if (!user.username && user.passwordHash) throw new HttpError(400, 'Give this account a username.');
  try {
    await user.save();
  } catch (error) {
    if (error.code === 11000) throw new HttpError(409, 'This username or mobile number is already used by another account.');
    throw error;
  }
  if (closeSessions) await Session.deleteMany({ user: user._id });
  if (changed.length) audit(req, `${user.username || user.id}: ${changed.join(', ')}`);
  res.json(view(user.toObject()));
}));

export default router;
