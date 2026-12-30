import mongoose from 'mongoose';
import {
  BUSINESS_STATUS,
  BUSINESS_STATUS_VALUES,
  DEFAULT_TIMEZONE,
  PRICE_RANGE,
  PRICE_RANGE_VALUES,
  VERIFICATION_STATUS,
  VERIFICATION_STATUS_VALUES,
} from '@nearbite/shared';

const businessSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, trim: true, maxlength: 1500, default: '' },

    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    foodTypes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'FoodType' }],

    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    authorizedManagers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    // Address & GeoJSON location (STRICT ORDER: [longitude, latitude])
    address: {
      street: { type: String, required: true, trim: true, maxlength: 200 },
      landmark: { type: String, trim: true, maxlength: 160, default: '' },
      area: { type: String, required: true, trim: true, maxlength: 100, index: true },
      city: { type: String, required: true, trim: true, maxlength: 100, index: true },
      state: { type: String, required: true, trim: true, maxlength: 100 },
      postalCode: { type: String, trim: true, maxlength: 16, default: '' },
      country: { type: String, trim: true, default: 'India' },
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
        validate: {
          validator(coords) {
            return (
              Array.isArray(coords) &&
              coords.length === 2 &&
              Number.isFinite(coords[0]) &&
              Number.isFinite(coords[1]) &&
              coords[0] >= -180 &&
              coords[0] <= 180 &&
              coords[1] >= -90 &&
              coords[1] <= 90
            );
          },
          message: 'Coordinates must be [longitude, latitude] within valid Earth bounds.',
        },
      },
    },
    timezone: { type: String, default: DEFAULT_TIMEZONE, trim: true },

    contact: {
      phone: { type: String, trim: true, maxlength: 20, default: '' },
      altPhone: { type: String, trim: true, maxlength: 20, default: '' },
      email: { type: String, trim: true, lowercase: true, maxlength: 120, default: '' },
      website: { type: String, trim: true, maxlength: 200, default: '' },
    },

    priceRange: { type: String, enum: PRICE_RANGE_VALUES, default: PRICE_RANGE.BUDGET, index: true },
    averageCostForTwo: { type: Number, min: 0, max: 50000, default: null },
    priceLastUpdatedAt: { type: Date, default: null },

    verificationStatus: {
      type: String,
      enum: VERIFICATION_STATUS_VALUES,
      default: VERIFICATION_STATUS.COMMUNITY_ADDED,
      index: true,
    },
    status: {
      type: String,
      enum: BUSINESS_STATUS_VALUES,
      default: BUSINESS_STATUS.ACTIVE,
      index: true,
    },
    temporaryClosureReason: { type: String, trim: true, maxlength: 300, default: '' },
    temporaryClosureUntil: { type: Date, default: null },
    suspensionReason: { type: String, trim: true, maxlength: 300, default: '' },

    coverPhotoUrl: { type: String, trim: true, default: '' },
    coverPhotoAlt: { type: String, trim: true, maxlength: 160, default: '' },

    // Cached aggregate metrics (always recomputed server-side from Review documents)
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    favoriteCount: { type: Number, default: 0, min: 0 },
    isFeatured: { type: Boolean, default: false, index: true },

    // Future-ready hook (strictly unused/free in V1)
    planTier: { type: String, enum: ['FREE'], default: 'FREE' },
  },
  { timestamps: true }
);

// Geospatial index for MongoDB $geoNear / $nearSphere queries
businessSchema.index({ location: '2dsphere' });
// Compound indexes for common discovery queries
businessSchema.index({ status: 1, category: 1, averageRating: -1 });
businessSchema.index({ status: 1, 'address.city': 1, 'address.area': 1 });
businessSchema.index({ status: 1, isFeatured: -1, averageRating: -1 });
businessSchema.index({
  name: 'text',
  description: 'text',
  'address.area': 'text',
  'address.city': 'text',
});

export const Business = mongoose.model('Business', businessSchema);
