import 'dotenv/config';
import mongoose from 'mongoose';
import { User, ACCOUNT_ROLES } from '../models/Account.js';
import { connectDB } from '../config/db.js';

const [phone, role] = process.argv.slice(2);
if (!/^\+91[6-9]\d{9}$/.test(phone || '') || !ACCOUNT_ROLES.includes(role)) {
  throw new Error('Usage: npm run account:role --prefix server -- +91XXXXXXXXXX buyer|staff|vendor|admin');
}

try {
  await connectDB();
  const result = await User.updateOne({ phone }, {
    $set: { role },
    ...(role !== 'vendor' ? { $unset: { vendorId: 1 } } : {}),
  }, { runValidators: true });
  if (!result.matchedCount) throw new Error('Account not found. The account must sign in before assigning its role.');
  console.log(`Account role set to ${role}.`);
} finally {
  await mongoose.disconnect();
}
