import mongoose from 'mongoose';

const menuItemSchema = new mongoose.Schema(
  {
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    menu: { type: mongoose.Schema.Types.ObjectId, ref: 'Menu', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 400, default: '' },
    price: { type: Number, required: true, min: 0, max: 100000 },
    currency: { type: String, default: 'INR', maxlength: 5 },
    unit: { type: String, trim: true, maxlength: 40, default: '' }, // e.g. "per plate", "6 pcs"
    isVeg: { type: Boolean, default: true },
    isAvailable: { type: Boolean, default: true },
    isPopular: { type: Boolean, default: false },
    foodType: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodType', default: null },
    priceLastUpdatedAt: { type: Date, default: Date.now },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

menuItemSchema.index({ business: 1, menu: 1, isAvailable: 1 });
menuItemSchema.index({ name: 'text', description: 'text' });

export const MenuItem = mongoose.model('MenuItem', menuItemSchema);
