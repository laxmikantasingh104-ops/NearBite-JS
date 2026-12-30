import mongoose from 'mongoose';
import { REPORT_TYPES } from '@nearbite/shared';

const reportSchema = new mongoose.Schema(
  {
    targetType: { type: String, enum: ['BUSINESS', 'REVIEW'], required: true, index: true },
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    review: { type: mongoose.Schema.Types.ObjectId, ref: 'Review', default: null },
    menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', default: null },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    reportType: { type: String, enum: REPORT_TYPES, required: true, index: true },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 1500 },
    reportedPrice: { type: Number, min: 0, default: null },
    status: {
      type: String,
      enum: ['OPEN', 'ESCALATED', 'RESOLVED', 'DISMISSED'],
      default: 'OPEN',
      index: true,
    },
    resolutionNote: { type: String, trim: true, maxlength: 1000, default: '' },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolvedAt: { type: Date, default: null },
    linkedDispute: { type: mongoose.Schema.Types.ObjectId, ref: 'Dispute', default: null },
  },
  { timestamps: true }
);

reportSchema.index({ status: 1, createdAt: -1 });

export const Report = mongoose.model('Report', reportSchema);
