import mongoose from 'mongoose';

/**
 * Private evidence attached to a Dispute. Stored in non-public storage
 * and served only to authorized admins, the business owner, or the submitter.
 */
const disputeEvidenceSchema = new mongoose.Schema(
  {
    dispute: { type: mongoose.Schema.Types.ObjectId, ref: 'Dispute', required: true, index: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    uploaderRole: { type: String, enum: ['CUSTOMER', 'OWNER', 'ADMIN'], required: true },
    storageKey: { type: String, required: true },
    storageProvider: { type: String, default: 'local' },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    note: { type: String, trim: true, maxlength: 500, default: '' },
    isPrivate: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const DisputeEvidence = mongoose.model('DisputeEvidence', disputeEvidenceSchema);
