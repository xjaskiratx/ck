import mongoose from 'mongoose';

const inquirySchema = new mongoose.Schema(
  {
    buyer: {
      name: { type: String, required: true },
      company: { type: String, required: true },
      email: { type: String, required: true },
      notes: { type: String }
    },
    items: [
      {
        id: String,
        title: String,
        category: String,
        quantity: Number,
        moq: String
      }
    ],
    status: {
      type: String,
      enum: ['pending', 'reviewed', 'quoted', 'samples_dispatched'],
      default: 'pending'
    }
  },
  { timestamps: true }
);

export default mongoose.model('Inquiry', inquirySchema);
