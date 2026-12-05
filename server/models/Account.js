import mongoose from 'mongoose';

const { Schema, model } = mongoose;
const owner = { type: Schema.Types.ObjectId, ref: 'User', required: true };
const expiresAt = { type: Date, required: true, expires: 0 };
export const ACCOUNT_ROLES = ['buyer', 'staff', 'vendor', 'admin'];

export const User = model('User', new Schema({
  phone: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  verifiedAt: { type: Date, required: true },
  role: { type: String, enum: ACCOUNT_ROLES, default: 'buyer' },
  vendorId: { type: Schema.Types.ObjectId, ref: 'Vendor', index: true },
  demoExpiresAt: { type: Date, expires: 0 },
}, { timestamps: true }));

export const Session = model('Session', new Schema({
  user: owner,
  tokenHash: { type: String, required: true, unique: true },
  expiresAt,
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
