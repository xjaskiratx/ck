import 'dotenv/config';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import { connectDB } from '../config/db.js';
import { homepageIds, hotDeals, trendingIds } from '../data/merchandising.js';

try {
  await connectDB();
  const placement = (productId, field, value) => ({
    updateOne: {
      filter: { id: `ck-${productId}`, [field]: { $exists: false } },
      update: { $set: { [field]: value } },
    },
  });
  const result = await Product.bulkWrite([
    ...homepageIds.map((id, index) => placement(id, 'homepageRank', index + 1)),
    ...trendingIds.map((id, index) => placement(id, 'trendingRank', index + 1)),
    ...hotDeals.flatMap(([id, originalPrice], index) => [
      placement(id, 'hotDealRank', index + 1),
      placement(id, 'cutoutPrice', originalPrice),
    ]),
  ]);
  console.log(`Added ${result.modifiedCount} merchandising values.`);
} finally {
  await mongoose.disconnect();
}
