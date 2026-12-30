import { Router } from 'express';
import { z } from 'zod';
import { DISPUTE_STATUS, REPORT_TYPES } from '@nearbite/shared';
import { Business, Dispute, Report, Review } from '../../models/index.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { requireAuth } from '../../middleware/auth.js';
import { writeLimiter } from '../../middleware/rateLimiters.js';
import { validate } from '../../middleware/validate.js';
import { ApiError } from '../../utils/ApiError.js';
import { createNotification } from '../../services/auditService.js';

const router = Router();

const createReportSchema = z.object({
  targetType: z.enum(['BUSINESS', 'REVIEW']).optional().default('BUSINESS'),
  businessId: z.string().regex(/^[a-fA-F0-9]{24}$/),
  reviewId: z.string().regex(/^[a-fA-F0-9]{24}$/).nullable().optional().default(null),
  menuItemId: z.string().regex(/^[a-fA-F0-9]{24}$/).nullable().optional().default(null),
  reportType: z.enum(REPORT_TYPES),
  description: z.string().trim().min(10, 'Please explain the issue in at least 10 characters.').max(1500),
  reportedPrice: z.coerce.number().min(0).max(100000).nullable().optional().default(null),
});

router.post(
  '/',
  requireAuth,
  writeLimiter,
  validate({ body: createReportSchema }),
  asyncHandler(async (req, res) => {
    const data = req.validatedBody;
    const business = await Business.findById(data.businessId);
    if (!business) throw ApiError.notFound('Business not found.');

    if (data.targetType === 'REVIEW') {
      if (!data.reviewId) throw ApiError.badRequest('Review ID is required to report a review.');
      const review = await Review.findOne({ _id: data.reviewId, business: business._id });
      if (!review) throw ApiError.notFound('Review not found.');
      review.flaggedCount = (review.flaggedCount || 0) + 1;
      await review.save();
    }

    const report = await Report.create({
      targetType: data.targetType,
      business: business._id,
      review: data.reviewId,
      menuItem: data.menuItemId,
      reportedBy: req.user._id,
      reportType: data.reportType,
      description: data.description,
      reportedPrice: data.reportedPrice,
      status: 'OPEN',
    });

    // Open a private dispute record for business-level reports so owners can respond cleanly
    let dispute = null;
    if (data.targetType === 'BUSINESS') {
      dispute = await Dispute.create({
        business: business._id,
        report: report._id,
        openedBy: req.user._id,
        disputeType: data.reportType,
        status: DISPUTE_STATUS.OPEN,
        summary: data.description,
        isPrivate: true,
      });
      report.linkedDispute = dispute._id;
      await report.save();

      if (business.owner) {
        await createNotification({
          userId: business.owner,
          type: 'DISPUTE',
          title: `New information report on ${business.name}`,
          message: `Issue type: ${data.reportType.replace(/_/g, ' ')}. Review and respond privately from your owner dashboard.`,
          link: '/owner',
        });
      }
    }

    res.status(201).json({
      success: true,
      data: {
        report,
        dispute,
        message: 'Report submitted securely. Our team and the business owner can review this privately.',
      },
    });
  })
);

router.get(
  '/mine',
  requireAuth,
  asyncHandler(async (req, res) => {
    const reports = await Report.find({ reportedBy: req.user._id })
      .populate('business', 'name slug')
      .populate('linkedDispute', 'status ownerResponse adminResolution updatedAt')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, data: { reports } });
  })
);

export default router;
