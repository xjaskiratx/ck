import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Product from '../models/Product.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load real products from catalogue data
let MOCK_PRODUCTS = [];
try {
  const dataPath = path.resolve(__dirname, '../data/products.json');
  if (fs.existsSync(dataPath)) {
    MOCK_PRODUCTS = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
  }
} catch (e) {
  console.error('[Product Controller] Error loading products.json:', e);
}

export const getProducts = async (req, res) => {
  try {
    const { category } = req.query;
    let query = {};
    if (category) query.category = category;
    
    // Check if connected to Mongo
    if (Product.db?.readyState === 1) {
      const products = await Product.find(query);
      return res.json(products.length ? products : MOCK_PRODUCTS);
    }
    
    // Fallback in-memory
    let results = MOCK_PRODUCTS;
    if (category) results = results.filter((p) => p.category === category);
    res.json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    if (Product.db?.readyState === 1) {
      const prod = await Product.findById(id);
      if (prod) return res.json(prod);
    }
    const found = MOCK_PRODUCTS.find((p) => p.id === id);
    if (!found) return res.status(404).json({ message: 'Product not found' });
    res.json(found);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
