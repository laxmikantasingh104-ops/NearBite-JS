import mongoose from 'mongoose';

const businessPhotoSchema = new mongoose.Schema(
  {
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    url: { type: String, required: true, trim: true },
    storageKey: { type: String, required: true, trim: true },
    storageProvider: { type: String, default: 'local' },
    mimeType: { type: String, required: true },
    width: { type: Number, default: null },
    height: { type: Number, default: null },
    sizeBytes: { type: Number, default: null },
    caption: { type: String, trim: true, maxlength: 200, default: '' },
    photoType: {
      type: String,
      enum: ['COVER', 'FOOD', 'MENU_BOARD', 'EXTERIOR', 'INTERIOR', 'OTHER'],
      default: 'FOOD',
    },
    isApproved: { type: Boolean, default: true },
  },
  { timestamps: true }
);

businessPhotoSchema.index({ business: 1, isApproved: 1, createdAt: -1 });

export const BusinessPhoto = mongoose.model('BusinessPhoto', businessPhotoSchema);
