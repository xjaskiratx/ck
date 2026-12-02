import mongoose from 'mongoose';
import BuyerAnalytics from '../models/BuyerAnalytics.js';
import { User } from '../models/Account.js';
import Visit from '../models/Visit.js';
import { analyticsExpiry } from './analyticsWindow.js';

export async function storeSignupAttribution(user, attribution) {
  if (!attribution) return;
  try {
    await BuyerAnalytics.updateOne({ _id: user._id }, {
      $setOnInsert: { recordedAt: user.createdAt, expiresAt: analyticsExpiry(user.createdAt) },
      $set: { signupAttribution: attribution },
    }, { upsert: true });
  } catch (error) {
    console.error('Could not record sign-up attribution:', error.name);
  }
}

export async function migrateAnalyticsRetention(now = new Date()) {
  const migrations = mongoose.connection.collection('migrations');
  const migration = 'analytics-retention-v1';
  if (await migrations.findOne({ _id: migration })) return;

  const previous = User.collection.find({
    $or: [{ buyerProfile: { $exists: true } }, { signupAttribution: { $exists: true } }],
  }, { projection: { createdAt: 1, role: 1, demoExpiresAt: 1, buyerProfile: 1, signupAttribution: 1 } });
  for await (const user of previous) {
    if (user.createdAt instanceof Date && !user.demoExpiresAt && (!user.role || user.role === 'buyer')) {
      // Legacy profiles did not have their own timestamp.
      const expiresAt = analyticsExpiry(user.createdAt);
      if (expiresAt > now) {
        const { buyerProfile, signupAttribution } = user;
        const values = {
          recordedAt: user.createdAt, expiresAt,
          ...(buyerProfile && { buyerProfile }),
          ...(signupAttribution && { signupAttribution }),
        };
        await BuyerAnalytics.updateOne({ _id: user._id }, { $setOnInsert: values }, { upsert: true })
          .catch((error) => { if (error.code !== 11000) throw error; });
      }
    }
    await User.collection.updateOne({ _id: user._id }, { $unset: { buyerProfile: '', signupAttribution: '' } });
  }

  // Shorten legacy visit expiry where the existing 90-day window exceeds three calendar months.
  const expiry = { $dateAdd: { startDate: '$startedAt', unit: 'month', amount: 3, timezone: 'Asia/Kolkata' } };
  await Visit.collection.updateMany({ $expr: { $gt: ['$expiresAt', expiry] } }, [{ $set: { expiresAt: expiry } }]);
  await migrations.updateOne({ _id: migration }, { $setOnInsert: { completedAt: now } }, { upsert: true })
    .catch((error) => { if (error.code !== 11000) throw error; });
}
