import mongoose from 'mongoose';

const specialPeriodSchema = new mongoose.Schema(
  {
    openTime: { type: String, required: true, match: /^([01]\d|2[0-3]):([0-5]\d)$/ },
    closeTime: { type: String, required: true, match: /^([01]\d|2[0-3]):([0-5]\d)$/ },
  },
  { _id: false }
);

const specialHourSchema = new mongoose.Schema(
  {
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ }, // YYYY-MM-DD in business timezone
    isClosed: { type: Boolean, default: true },
    reason: { type: String, trim: true, maxlength: 160, default: 'Special holiday hours' },
    periods: { type: [specialPeriodSchema], default: [] },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

specialHourSchema.index({ business: 1, date: 1 }, { unique: true });

export const SpecialHour = mongoose.model('SpecialHour', specialHourSchema);
