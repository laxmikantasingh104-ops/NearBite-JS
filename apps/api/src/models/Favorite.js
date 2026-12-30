import mongoose from 'mongoose';

const favoriteSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    note: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { timestamps: true }
);

// Strictly prevent duplicate favorites for the same user/business pair
favoriteSchema.index({ user: 1, business: 1 }, { unique: true });

export const Favorite = mongoose.model('Favorite', favoriteSchema);
