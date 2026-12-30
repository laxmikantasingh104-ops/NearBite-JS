import mongoose from 'mongoose';

/**
 * Immutable price audit trail. Whenever a menu item price changes,
 * a new PriceHistory record is appended preserving previousPrice and newPrice.
 */
const priceHistorySchema = new mongoose.Schema(
  {
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: true, index: true },
    itemName: { type: String, required: true, trim: true },
    previousPrice: { type: Number, required: true, min: 0 },
    newPrice: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },
    reason: { type: String, trim: true, maxlength: 240, default: '' },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    changedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false }
);

priceHistorySchema.index({ menuItem: 1, changedAt: -1 });
priceHistorySchema.index({ business: 1, changedAt: -1 });

export const PriceHistory = mongoose.model('PriceHistory', priceHistorySchema);
