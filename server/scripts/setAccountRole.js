import 'dotenv/config';
import mongoose from 'mongoose';
import { User, ACCOUNT_ROLES } from '../models/Account.js';
import { connectDB } from '../config/db.js';

// Sets an account's role. With a name it also creates the account when it does not exist yet,
// so staff/admin can be added before their first sign-in (they then sign in with a WhatsApp code).
//   npm run account:role --prefix server -- +919812345678 staff "Ramesh Kumar"
const [rawPhone, role, ...nameParts] = process.argv.slice(2);
const digits = String(rawPhone || '').replace(/[\s()-]/g, '');
const phone = /^(?:\+?91)?[6-9]\d{9}$/.test(digits) ? `+91${digits.slice(-10)}` : '';
const name = nameParts.join(' ').trim();
if (!phone || !ACCOUNT_ROLES.includes(role)) {
  throw new Error('Usage: npm run account:role --prefix server -- +91XXXXXXXXXX buyer|staff|vendor|admin ["Full Name"]');
}

try {
  await connectDB();
  const result = await User.updateOne({ phone }, {
    $set: { role },
    ...(role !== 'vendor' ? { $unset: { vendorId: 1 } } : {}),
  }, { runValidators: true });
  if (result.matchedCount) {
    console.log(`Account ${phone} role set to ${role}.`);
  } else if (name) {
    await User.create({ phone, name, role, verifiedAt: new Date() });
    console.log(`Account ${phone} created as ${role} (${name}).`);
  } else {
    throw new Error('Account not found. Add the person\'s name to create it, e.g. +919812345678 staff "Ramesh Kumar".');
  }
} finally {
  await mongoose.disconnect();
}
