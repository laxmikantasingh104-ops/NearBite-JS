import mongoose from 'mongoose';
import { VERIFICATION_STATUS_VALUES } from '@nearbite/shared';

const businessVerificationSchema = new mongoose.Schema(
  {
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    previousStatus: { type: String, enum: VERIFICATION_STATUS_VALUES, required: true },
    requestedStatus: { type: String, enum: VERIFICATION_STATUS_VALUES, required: true },
    resultingStatus: { type: String, enum: VERIFICATION_STATUS_VALUES, default: null },
    evidenceType: {
      type: String,
      enum: [
        'STOREFRONT_PHOTO',
        'MENU_BOARD_PHOTO',
        'UTILITY_OR_RENT_RECEIPT',
        'FSSAI_OR_LICENSE',
        'PHONE_CALLBACK',
        'ADMIN_CHECK',
      ],
      required: true,
    },
    evidenceSummary: { type: String, trim: true, maxlength: 1000, default: '' },
    privateFileKey: { type: String, default: null },
    privateFileProvider: { type: String, default: null },
    decision: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
      index: true,
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    reviewNotes: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { timestamps: true }
);

businessVerificationSchema.index({ business: 1, createdAt: -1 });

export const BusinessVerification = mongoose.model(
  'BusinessVerification',
  businessVerificationSchema
);
