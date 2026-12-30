import mongoose from 'mongoose';

const businessChangeHistorySchema = new mongoose.Schema(
  {
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    changeType: {
      type: String,
      enum: [
        'CREATED',
        'INFO_UPDATED',
        'LOCATION_UPDATED',
        'HOURS_UPDATED',
        'SPECIAL_HOUR_UPDATED',
        'MENU_UPDATED',
        'PRICE_UPDATED',
        'STATUS_CHANGED',
        'VERIFICATION_CHANGED',
        'OWNERSHIP_CHANGED',
      ],
      required: true,
    },
    summary: { type: String, required: true, trim: true, maxlength: 500 },
    previousValue: { type: mongoose.Schema.Types.Mixed, default: null },
    newValue: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

businessChangeHistorySchema.index({ business: 1, createdAt: -1 });

export const BusinessChangeHistory = mongoose.model(
  'BusinessChangeHistory',
  businessChangeHistorySchema
);
