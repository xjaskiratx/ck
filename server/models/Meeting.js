import mongoose from 'mongoose';

const meetingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    name: { type: String, required: true, maxlength: 120 },
    phone: { type: String, required: true, maxlength: 24 },
    company: { type: String, maxlength: 160, default: '' },
    preferredDate: { type: String, required: true, maxlength: 20 },
    preferredTime: { type: String, required: true, maxlength: 30 },
    meetingType: {
      type: String,
      enum: ['showroom_visit', 'video_call', 'phone_call'],
      default: 'phone_call',
    },
    notes: { type: String, maxlength: 500, default: '' },
    status: {
      type: String,
      enum: ['scheduled', 'completed', 'cancelled'],
      default: 'scheduled',
    },
  },
  { timestamps: true }
);

meetingSchema.index({ preferredDate: 1, createdAt: -1 });

export default mongoose.model('Meeting', meetingSchema);
