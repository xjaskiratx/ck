import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import { connectDB } from '../config/db.js';

try {
  const products = JSON.parse(await readFile(new URL('../data/products.json', import.meta.url), 'utf8'));
  await connectDB();
  await Product.bulkWrite(products.map((product) => ({
    updateOne: { filter: { id: product.id }, update: { $set: product }, upsert: true },
  })));
  console.log(`Imported ${products.length} catalogue products.`);
} finally {
  await mongoose.disconnect();
}
