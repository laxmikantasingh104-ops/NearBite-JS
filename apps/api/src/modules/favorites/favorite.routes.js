import { Router } from 'express';
import { Business, Favorite } from '../../models/index.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { requireAuth } from '../../middleware/auth.js';
import { ApiError } from '../../utils/ApiError.js';
import { isValidObjectIdString } from '../../utils/sanitize.js';
import { enrichBusinesses } from '../businesses/business.service.js';

const router = Router();

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const favs = await Favorite.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .populate({
        path: 'business',
        populate: [
          { path: 'category', select: 'name slug icon' },
          { path: 'foodTypes', select: 'name slug' },
        ],
      })
      .lean();

    const validBusinesses = favs.map((f) => f.business).filter(Boolean);
    const enriched = await enrichBusinesses(validBusinesses);

    res.json({
      success: true,
      data: {
        items: enriched.map((b) => ({ ...b, isFavorited: true })),
      },
    });
  })
);

router.post(
  '/:businessId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { businessId } = req.params;
    if (!isValidObjectIdString(businessId)) throw ApiError.badRequest('Invalid business ID.');

    const business = await Business.findById(businessId);
    if (!business) throw ApiError.notFound('Business not found.');

    const existing = await Favorite.findOne({ user: req.user._id, business: business._id });
    if (existing) {
      return res.json({
        success: true,
        data: { favorite: existing, alreadySaved: true, message: 'Already in favorites.' },
      });
    }

    const favorite = await Favorite.create({
      user: req.user._id,
      business: business._id,
    });

    await Business.updateOne({ _id: business._id }, { $inc: { favoriteCount: 1 } });

    res.status(201).json({
      success: true,
      data: { favorite, alreadySaved: false, message: 'Saved to favorites.' },
    });
  })
);

router.delete(
  '/:businessId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { businessId } = req.params;
    if (!isValidObjectIdString(businessId)) throw ApiError.badRequest('Invalid business ID.');

    const deleted = await Favorite.findOneAndDelete({
      user: req.user._id,
      business: businessId,
    });

    if (deleted) {
      await Business.updateOne(
        { _id: businessId, favoriteCount: { $gt: 0 } },
        { $inc: { favoriteCount: -1 } }
      );
    }

    res.json({ success: true, data: { message: 'Removed from favorites.' } });
  })
);

export default router;
