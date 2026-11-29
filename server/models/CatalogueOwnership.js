import mongoose from 'mongoose';

const { Schema, model } = mongoose;
export const CATALOGUE_AUDIENCES = ['men', 'women', 'kids'];
const relation = (ref, required = true) => ({ type: Schema.Types.ObjectId, ref, required });
const fields = {
  name: { type: String, required: true },
  key: { type: String, required: true },
  description: String,
};

export const Vendor = model('Vendor', new Schema({
  ...fields,
  key: { ...fields.key, unique: true },
}, { timestamps: true }));

const brandSchema = new Schema({
  ...fields,
  key: { ...fields.key, unique: true },
  vendorId: { ...relation('Vendor'), immutable: true, index: true },
}, { timestamps: true });
export const Brand = model('Brand', brandSchema);

const categorySchema = new Schema({
  ...fields,
  vendorId: { ...relation('Vendor'), immutable: true },
  brandId: { ...relation('Brand'), immutable: true },
  parentId: { ...relation('CatalogueCategory', false), default: null, immutable: true },
  audience: { type: String, enum: CATALOGUE_AUDIENCES, required: true, immutable: true },
}, { timestamps: true });
categorySchema.index({ brandId: 1, parentId: 1, audience: 1, key: 1 }, { unique: true });
categorySchema.index({ vendorId: 1, brandId: 1 });
export const CatalogueCategory = model('CatalogueCategory', categorySchema);
