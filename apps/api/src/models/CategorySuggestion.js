import mongoose from 'mongoose';
import { SUGGESTION_STATUS, SUGGESTION_STATUS_VALUES } from '@nearbite/shared';

const categorySuggestionSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ['FOOD_TYPE'], default: 'FOOD_TYPE' },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 50 },
    slug: { type: String, required: true, lowercase: true, trim: true, index: true },
    reason: { type: String, trim: true, maxlength: 400, default: '' },
    suggestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', default: null },
    status: {
      type: String,
      enum: SUGGESTION_STATUS_VALUES,
      default: SUGGESTION_STATUS.PENDING,
      index: true,
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    reviewNote: { type: String, trim: true, maxlength: 400, default: '' },
  },
  { timestamps: true }
);

categorySuggestionSchema.index({ slug: 1, status: 1 });

export const CategorySuggestion = mongoose.model('CategorySuggestion', categorySuggestionSchema);
