import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    desc: { type: String, required: true },
    img: { type: String, required: true },
    category: { type: String, required: true, enum: ['men', 'women', 'kids'] },
    comp: { type: String, required: true },
    gauge: { type: String, required: true },
    moq: { type: String, required: true },
    lead: { type: String, required: true },
    priceTier: {
      type: Map,
      of: Number,
      default: { '50': 28, '100': 24, '500': 19 }
    }
  },
  { timestamps: true }
);

export default mongoose.model('Product', productSchema);
