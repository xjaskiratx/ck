import mongoose from 'mongoose';

const inquirySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    submissionKey: { type: String, select: false },
    submissionHash: { type: String, select: false },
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
        quantity: { type: Number, min: 1, max: 10000, required: true },
        moq: String
      }
    ],
    status: {
      type: String,
      enum: ['pending', 'reviewed', 'quoted', 'samples_dispatched'],
      default: 'pending'
    },
    quote: {
      totalPaise: { type: Number, min: 1 },
      terms: String,
      issuedAt: Date,
    },
    revision: { type: Number, default: 0 },
    staffUpdates: {
      type: [{
        staff: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        status: { type: String, required: true },
        at: { type: Date, required: true },
        quoteTotalPaise: Number,
      }],
      select: false,
    },
  },
  { timestamps: true }
);

inquirySchema.index({ submissionKey: 1 }, { unique: true, sparse: true });
inquirySchema.index({ user: 1, _id: -1 });
inquirySchema.index({ status: 1, _id: -1 });
inquirySchema.index({ createdAt: -1 });
inquirySchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('Inquiry', inquirySchema);
