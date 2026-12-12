import mongoose from 'mongoose';

// Chat questions the bots' knowledge could not answer (answered by AI or the generic reply).
// Staff read the top ones and add answers to the WhatsApp bots' training, which the website
// imports too. Text only: digit runs that look like phone numbers are masked before saving.
const assistantMissSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, maxlength: 300 },
    normalized: { type: String, required: true, maxlength: 300, index: true },
    language: { type: String, enum: ['en', 'hi', 'hinglish'], default: 'en' },
    answeredBy: { type: String, enum: ['ai', 'weak-keyword', 'generic', 'products'], default: 'generic' },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

assistantMissSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('AssistantMiss', assistantMissSchema);
