import mongoose from 'mongoose';

const periodSchema = new mongoose.Schema(
  {
    openTime: { type: String, required: true, match: /^([01]\d|2[0-3]):([0-5]\d)$/ },
    closeTime: { type: String, required: true, match: /^([01]\d|2[0-3]):([0-5]\d)$/ },
  },
  { _id: false }
);

const businessHourSchema = new mongoose.Schema(
  {
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    dayOfWeek: { type: Number, required: true, min: 0, max: 6 }, // 0=Sunday ... 6=Saturday
    isClosed: { type: Boolean, default: false },
    periods: { type: [periodSchema], default: [] },
  },
  { timestamps: true }
);

businessHourSchema.index({ business: 1, dayOfWeek: 1 }, { unique: true });

export const BusinessHour = mongoose.model('BusinessHour', businessHourSchema);
