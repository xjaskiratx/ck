import mongoose from 'mongoose';
import { attributionSchema } from './Visit.js';

const { Schema, model } = mongoose;
const buyerProfileSchema = new Schema({
  businessType: { type: String, enum: ['manufacturer', 'retailer', 'wholesaler', 'distributor', 'other'] },
  interestedCategories: [{ type: String, maxlength: 80 }],
  budgetRange: { type: String, enum: ['below_75k', '75k_125k', '125k_175k', '175k_225k', 'above_225k'] },
  city: { type: String, maxlength: 80 },
  state: { type: String, maxlength: 80 },
}, { _id: false });

const buyerAnalyticsSchema = new Schema({
  _id: Schema.Types.ObjectId,
  recordedAt: { type: Date, required: true, index: true },
  expiresAt: { type: Date, required: true, expires: 0 },
  buyerProfile: buyerProfileSchema,
  signupAttribution: attributionSchema,
});

export default model('BuyerAnalytics', buyerAnalyticsSchema);
