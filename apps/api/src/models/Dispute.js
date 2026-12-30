import mongoose from 'mongoose';
import { DISPUTE_STATUS, DISPUTE_STATUS_VALUES, REPORT_TYPES } from '@nearbite/shared';

const disputeSchema = new mongoose.Schema(
  {
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    report: { type: mongoose.Schema.Types.ObjectId, ref: 'Report', required: true, unique: true },
    openedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    disputeType: { type: String, enum: REPORT_TYPES, required: true },
    status: {
      type: String,
      enum: DISPUTE_STATUS_VALUES,
      default: DISPUTE_STATUS.OPEN,
      index: true,
    },
    summary: { type: String, required: true, trim: true, maxlength: 1500 },
    ownerResponse: {
      text: { type: String, trim: true, maxlength: 1500, default: '' },
      respondedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      respondedAt: { type: Date, default: null },
    },
    adminResolution: {
      decision: { type: String, trim: true, maxlength: 1000, default: '' },
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      reviewedAt: { type: Date, default: null },
    },
    isPrivate: { type: Boolean, default: true },
  },
  { timestamps: true }
);

disputeSchema.index({ business: 1, status: 1, createdAt: -1 });

export const Dispute = mongoose.model('Dispute', disputeSchema);
