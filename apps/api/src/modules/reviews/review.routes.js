import { Router } from 'express';
import { z } from 'zod';
import { MODERATION_STATUS, ROLES } from '@nearbite/shared';
import { Business, Review } from '../../models/index.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { requireAuth } from '../../middleware/auth.js';
import { writeLimiter } from '../../middleware/rateLimiters.js';
import { validate } from '../../middleware/validate.js';
import { ApiError } from '../../utils/ApiError.js';
import { isValidObjectIdString } from '../../utils/sanitize.js';
import { recomputeBusinessRating } from '../businesses/business.service.js';
import { createNotification } from '../../services/auditService.js';

const router = Router();

const createReviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().default(''),
  comment: z.string().trim().min(10, 'Review must be at least 10 characters.').max(1500),
});

const respondSchema = z.object({
  text: z.string().trim().min(5, 'Response must be at least 5 characters.').max(1000),
});

router.get(
  '/business/:businessId',
  asyncHandler(async (req, res) => {
    const { businessId } = req.params;
    if (!isValidObjectIdString(businessId)) throw ApiError.badRequest('Invalid business ID.');

    const reviews = await Review.find({
      business: businessId,
      moderationStatus: MODERATION_STATUS.PUBLISHED,
    })
      .populate('author', 'name')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    res.json({ success: true, data: { reviews } });
  })
);

router.post(
  '/business/:businessId',
  requireAuth,
  writeLimiter,
  validate({ body: createReviewSchema }),
  asyncHandler(async (req, res) => {
    const { businessId } = req.params;
    if (!isValidObjectIdString(businessId)) throw ApiError.badRequest('Invalid business ID.');

    const business = await Business.findById(businessId);
    if (!business) throw ApiError.notFound('Business not found.');

    // Owners cannot post self-reviews on their own listing
    if (business.owner && String(business.owner) === String(req.user._id)) {
      throw ApiError.forbidden('Business owners cannot review their own business.');
    }

    const existing = await Review.findOne({ business: business._id, author: req.user._id });
    if (existing) {
      throw ApiError.conflict('You have already reviewed this business. You can edit your existing review instead.');
    }

    const review = await Review.create({
      business: business._id,
      author: req.user._id,
      rating: req.validatedBody.rating,
      title: req.validatedBody.title,
      comment: req.validatedBody.comment,
      moderationStatus: MODERATION_STATUS.PUBLISHED,
    });

    const stats = await recomputeBusinessRating(business._id);

    if (business.owner) {
      await createNotification({
        userId: business.owner,
        type: 'REVIEW',
        title: `New ${review.rating}★ review on ${business.name}`,
        message: 'A customer shared a review. You can post a polite public response from your dashboard.',
        link: `/owner`,
      });
    }

    const populated = await Review.findById(review._id).populate('author', 'name').lean();
    res.status(201).json({ success: true, data: { review: populated, stats } });
  })
);

router.patch(
  '/:reviewId',
  requireAuth,
  validate({ body: createReviewSchema.partial() }),
  asyncHandler(async (req, res) => {
    const review = await Review.findById(req.params.reviewId);
    if (!review) throw ApiError.notFound('Review not found.');

    if (String(review.author) !== String(req.user._id) && req.user.role !== ROLES.ADMIN) {
      throw ApiError.forbidden('You can only edit your own review.');
    }

    if (req.validatedBody.rating !== undefined) review.rating = req.validatedBody.rating;
    if (req.validatedBody.title !== undefined) review.title = req.validatedBody.title;
    if (req.validatedBody.comment !== undefined) review.comment = req.validatedBody.comment;
    review.editedAt = new Date();
    await review.save();

    const stats = await recomputeBusinessRating(review.business);
    const populated = await Review.findById(review._id).populate('author', 'name').lean();

    res.json({ success: true, data: { review: populated, stats } });
  })
);

// Only the review author or an ADMIN may delete a review. Owners CANNOT silently delete negative reviews!
router.delete(
  '/:reviewId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const review = await Review.findById(req.params.reviewId);
    if (!review) throw ApiError.notFound('Review not found.');

    if (String(review.author) !== String(req.user._id) && req.user.role !== ROLES.ADMIN) {
      throw ApiError.forbidden(
        'Only the review author or an administrator can delete a review. Business owners may respond or flag abusive content.'
      );
    }

    const businessId = review.business;
    await review.deleteOne();
    const stats = await recomputeBusinessRating(businessId);

    res.json({ success: true, data: { message: 'Review removed.', stats } });
  })
);

// Owner response to a review
router.post(
  '/:reviewId/respond',
  requireAuth,
  validate({ body: respondSchema }),
  asyncHandler(async (req, res) => {
    const review = await Review.findById(req.params.reviewId);
    if (!review) throw ApiError.notFound('Review not found.');

    const business = await Business.findById(review.business);
    if (!business) throw ApiError.notFound('Business not found.');

    const userId = String(req.user._id);
    const isOwner = business.owner && String(business.owner) === userId;
    const isManager = (business.authorizedManagers || []).some((m) => String(m) === userId);
    if (!isOwner && !isManager && req.user.role !== ROLES.ADMIN) {
      throw ApiError.forbidden('Only the authorized business owner can respond to this review.');
    }

    review.ownerResponse = {
      text: req.validatedBody.text,
      respondedBy: req.user._id,
      respondedAt: new Date(),
    };
    await review.save();

    res.json({ success: true, data: { review } });
  })
);

export default router;
