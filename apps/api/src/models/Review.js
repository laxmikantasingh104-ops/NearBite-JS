import mongoose from 'mongoose';
import { MODERATION_STATUS, MODERATION_STATUS_VALUES } from '@nearbite/shared';

const reviewSchema = new mongoose.Schema(
  {
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, trim: true, maxlength: 120, default: '' },
    comment: { type: String, required: true, trim: true, minlength: 10, maxlength: 1500 },
    visitDate: { type: Date, default: null },
    moderationStatus: {
      type: String,
      enum: MODERATION_STATUS_VALUES,
      default: MODERATION_STATUS.PUBLISHED,
      index: true,
    },
    moderationNote: { type: String, trim: true, maxlength: 500, default: '' },
    flaggedCount: { type: Number, default: 0 },
    ownerResponse: {
      text: { type: String, trim: true, maxlength: 1000, default: '' },
      respondedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      respondedAt: { type: Date, default: null },
    },
    editedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Prevent duplicate spam reviews by same user for same business
reviewSchema.index({ business: 1, author: 1 }, { unique: true });
reviewSchema.index({ business: 1, moderationStatus: 1, createdAt: -1 });

export const Review = mongoose.model('Review', reviewSchema);
