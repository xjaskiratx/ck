import mongoose from 'mongoose';

const { Schema, model } = mongoose;

export const attributionSchema = new Schema({
  source: String,
  medium: String,
  campaign: String,
  referrer: String,
}, { _id: false });

const visitSchema = new Schema({
  _id: String,
  startedAt: { type: Date, required: true, index: true },
  expiresAt: { type: Date, required: true, expires: 0 },
  attribution: attributionSchema,
  events: { type: Map, of: Number },
  pages: { type: Map, of: Number },
});

export default model('Visit', visitSchema);
