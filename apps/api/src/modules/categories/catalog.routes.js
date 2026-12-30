import { Router } from 'express';
import { z } from 'zod';
import { PRESET_LOCATIONS, slugifyText } from '@nearbite/shared';
import { Business, Category, CategorySuggestion, FoodType } from '../../models/index.js';
import { env } from '../../config/env.js';
import { getDatabaseHealth } from '../../config/database.js';
import { geocodeAddress } from '../../services/geocodingService.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ApiError } from '../../utils/ApiError.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    data: {
      service: 'nearbite-api',
      status: 'ok',
      environment: env.NODE_ENV,
      database: getDatabaseHealth(),
      timestamp: new Date().toISOString(),
    },
  });
});

router.get('/config/public', (_req, res) => {
  res.json({
    success: true,
    data: {
      map: {
        provider: env.MAP_PROVIDER,
        tileUrl: env.MAP_TILE_URL,
        attribution: env.MAP_TILE_ATTRIBUTION,
      },
      geocodingProvider: env.GEOCODING_PROVIDER,
      storageProvider: env.STORAGE_PROVIDER,
      presetLocations: PRESET_LOCATIONS,
    },
  });
});

router.get(
  '/locations/geocode',
  asyncHandler(async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) {
      return res.json({ success: true, data: { results: [] } });
    }
    const results = await geocodeAddress(q);
    res.json({ success: true, data: { results } });
  })
);

router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const categories = await Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean();
    const counts = await Business.aggregate([
      { $match: { status: { $in: ['ACTIVE', 'TEMPORARILY_CLOSED'] } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
    res.json({
      success: true,
      data: {
        categories: categories.map((c) => ({
          ...c,
          id: String(c._id),
          businessCount: countMap.get(String(c._id)) || 0,
        })),
      },
    });
  })
);

router.get(
  '/food-types',
  asyncHandler(async (_req, res) => {
    const foodTypes = await FoodType.find({ isActive: true }).sort({ name: 1 }).lean();
    res.json({
      success: true,
      data: { foodTypes: foodTypes.map((f) => ({ ...f, id: String(f._id) })) },
    });
  })
);

const suggestionSchema = z.object({
  name: z.string().trim().min(2).max(50),
  reason: z.string().trim().max(400).optional().default(''),
  businessId: z.string().regex(/^[a-fA-F0-9]{24}$/).nullable().optional().default(null),
});

router.post(
  '/food-types/suggestions',
  requireAuth,
  validate({ body: suggestionSchema }),
  asyncHandler(async (req, res) => {
    const { name, reason, businessId } = req.validatedBody;
    const slug = slugifyText(name);
    if (!slug) throw ApiError.badRequest('Invalid food type name.');

    const existingType = await FoodType.findOne({ slug });
    if (existingType) {
      throw ApiError.conflict(`"${existingType.name}" already exists as a food type.`);
    }

    const existingPending = await CategorySuggestion.findOne({ slug, status: 'PENDING' });
    if (existingPending) {
      throw ApiError.conflict('This food type suggestion is already pending admin review.');
    }

    const suggestion = await CategorySuggestion.create({
      kind: 'FOOD_TYPE',
      name,
      slug,
      reason,
      suggestedBy: req.user._id,
      business: businessId,
      status: 'PENDING',
    });

    res.status(201).json({
      success: true,
      data: {
        suggestion,
        message: 'Food type suggestion submitted for admin approval.',
      },
    });
  })
);

export default router;
