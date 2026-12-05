import mongoose from 'mongoose';

const fields = Object.fromEntries(
  ('productId artNo brand title desc img category gender comp gauge moq lead priceLabel rate rateMax size pcsInSet colour fabric season remarks rawCategory categoryName weather').split(' ').map((key) => [key, String])
);

const schema = new mongoose.Schema({
  ...fields,
  id: { type: String, required: true, unique: true, sparse: true },
  url: { type: String, required: true, unique: true, sparse: true },
  images: [String],
  sizes: [String],
  colours: [String],
  priceTiers: [{ _id: false, label: String, value: String }],
  homepageRank: Number,
  trendingRank: Number,
  hotDealRank: Number,
  cutoutPrice: Number,
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', index: true, select: false },
  brandId: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand', select: false },
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'CatalogueCategory', select: false },
}, { id: false, timestamps: true });

schema.index({ category: 1, id: 1 });
schema.index({ brand: 1, id: 1 });
schema.index({ category: 1, brand: 1, id: 1 });
schema.index({ categoryName: 1, id: 1 });
schema.index({ season: 1, id: 1 });
schema.index({ homepageRank: 1, id: 1 }, { sparse: true });
schema.index({ trendingRank: 1, id: 1 }, { sparse: true });
schema.index({ hotDealRank: 1, id: 1 }, { sparse: true });
schema.index({ vendorId: 1, _id: -1 }, { sparse: true });
schema.index({ vendorId: 1, categoryId: 1, _id: -1 }, { sparse: true });
schema.index({ brandId: 1 }, { sparse: true });
schema.index({ categoryId: 1 }, { sparse: true });
schema.index({ productId: 1 }, { sparse: true });
schema.index({ artNo: 1 }, { sparse: true });

export default mongoose.model('Product', schema);
