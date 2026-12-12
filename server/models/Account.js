import mongoose from 'mongoose';

const { Schema, model } = mongoose;
const owner = { type: Schema.Types.ObjectId, ref: 'User', required: true };
const expiresAt = { type: Date, required: true, expires: 0 };
export const ACCOUNT_ROLES = ['buyer', 'staff', 'vendor', 'admin'];

export const User = model('User', new Schema({
  phone: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  verifiedAt: { type: Date, required: true },
  // false = account created without an OTP (SIGNIN_WITHOUT_OTP); unset/true = number confirmed by OTP.
  otpVerified: { type: Boolean },
  role: { type: String, enum: ACCOUNT_ROLES, default: 'buyer' },
  vendorId: { type: Schema.Types.ObjectId, ref: 'Vendor', index: true },
  demoExpiresAt: { type: Date, expires: 0 },
  // Staff/admin username + password sign-in (optional). Accounts made only for it have phone "login:<username>".
  username: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
  passwordHash: { type: String, select: false },
  failedLogins: { type: Number },
  lockedUntil: { type: Date },
  lastLoginAt: { type: Date },
  // An admin switched this staff account off: no sign-in, no access, sessions removed.
  disabled: { type: Boolean },
}, { timestamps: true }));

export const Session = model('Session', new Schema({
  user: owner,
  tokenHash: { type: String, required: true, unique: true },
  expiresAt,
  // false = signed in with name + number only (SIGNIN_WITHOUT_OTP), so the number is not proven.
  verified: { type: Boolean, default: true },
}));

export const OtpChallenge = model('OtpChallenge', new Schema({
  phone: { type: String, required: true, unique: true },
  digest: { type: String, required: true },
  role: { type: String, enum: ACCOUNT_ROLES, required: true },
  attempts: { type: Number, required: true },
  resendAt: { type: Date, required: true },
  expiresAt,
}));

function savedItemSchema(cart) {
  const schema = new Schema({
    user: owner,
    productId: { type: String, required: true },
    demoExpiresAt: { type: Date, expires: 0 },
    ...(cart ? { quantity: { type: Number, required: true, min: 1, max: 10000 } } : {}),
  }, { timestamps: true });
  schema.index({ user: 1, productId: 1 }, { unique: true });
  schema.index({ user: 1, createdAt: -1 });
  return schema;
}

export const WishlistItem = model('WishlistItem', savedItemSchema(false));
export const CartItem = model('CartItem', savedItemSchema(true));
