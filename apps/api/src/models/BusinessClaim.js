import mongoose from 'mongoose';
import { CLAIM_STATUS, CLAIM_STATUS_VALUES } from '@nearbite/shared';

const businessClaimSchema = new mongoose.Schema(
  {
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    claimant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    relationship: { type: String, required: true, trim: true, maxlength: 80 }, // e.g. Owner, Co-owner, Manager
    contactPhone: { type: String, trim: true, maxlength: 20, default: '' },
    message: { type: String, trim: true, maxlength: 1000, default: '' },
    evidenceNotes: { type: String, trim: true, maxlength: 1000, default: '' },
    evidenceFiles: [
      {
        key: { type: String, required: true },
        provider: { type: String, default: 'local' },
        evidenceType: { type: String, default: 'STOREFRONT_PHOTO' },
        mimeType: { type: String, default: '' },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    status: { type: String, enum: CLAIM_STATUS_VALUES, default: CLAIM_STATUS.PENDING, index: true },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    reviewNotes: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { timestamps: true }
);

businessClaimSchema.index({ business: 1, claimant: 1, status: 1 });

export const BusinessClaim = mongoose.model('BusinessClaim', businessClaimSchema);
