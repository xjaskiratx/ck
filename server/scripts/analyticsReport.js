import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { readAnalyticsReport } from '../services/analyticsReport.js';

const days = Number(process.argv[2] ?? 30);
if (!Number.isInteger(days) || days < 1 || days > 90) throw new Error('Choose a reporting window of 1–90 days.');

try {
  await connectDB();
  console.log(JSON.stringify(await readAnalyticsReport({ days }), null, 2));
} finally {
  await mongoose.disconnect();
}
