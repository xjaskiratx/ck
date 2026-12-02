import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Inquiry from '../models/Inquiry.js';
import Visit from '../models/Visit.js';
import BuyerAnalytics from '../models/BuyerAnalytics.js';
import { migrateAnalyticsRetention } from '../services/analyticsRetention.js';
import { User, Session, OtpChallenge, WishlistItem, CartItem } from '../models/Account.js';
import { Vendor, Brand, CatalogueCategory } from '../models/CatalogueOwnership.js';

export const isDatabaseReady = () => mongoose.connection.readyState === 1;

export async function connectDB() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/chamanknit', {
    serverSelectionTimeoutMS: 5000,
  });
  await Promise.all([Product, Inquiry, Visit, BuyerAnalytics, User, Session, OtpChallenge, WishlistItem, CartItem, Vendor, Brand, CatalogueCategory].map((model) => model.init()));
  await migrateAnalyticsRetention();
}
