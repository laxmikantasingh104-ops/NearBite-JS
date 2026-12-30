import { Router } from 'express';
import { z } from 'zod';
import { CLAIM_STATUS, VERIFICATION_STATUS } from '@nearbite/shared';
import {
  Business,
  BusinessClaim,
  BusinessHour,
  BusinessPhoto,
  BusinessVerification,
  Dispute,
  Menu,
  MenuItem,
  PriceHistory,
  Review,
  SpecialHour,
} from '../../models/index.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { requireAuth, requireBusinessManager } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ApiError } from '../../utils/ApiError.js';
import { enrichBusinesses } from '../businesses/business.service.js';

const router = Router();

// Owner dashboard overview & businesses
router.get(
  '/dashboard',
  requireAuth,
  asyncHandler(async (req, res) => {
    const businesses = await Business.find({
      $or: [{ owner: req.user._id }, { authorizedManagers: req.user._id }],
    })
      .populate('category', 'name slug icon')
      .populate('foodTypes', 'name slug')
      .sort({ updatedAt: -1 })
      .lean();

    const enriched = await enrichBusinesses(businesses);
    const ids = businesses.map((b) => b._id);

    const [openDisputes, totalReviews, claims, verifications] = await Promise.all([
      Dispute.countDocuments({ business: { $in: ids }, status: { $in: ['OPEN', 'OWNER_RESPONDED', 'UNDER_REVIEW'] } }),
      Review.countDocuments({ business: { $in: ids }, moderationStatus: 'PUBLISHED' }),
      BusinessClaim.find({ claimant: req.user._id })
        .populate('business', 'name slug verificationStatus')
        .sort({ createdAt: -1 })
        .lean(),
      BusinessVerification.find({ requestedBy: req.user._id })
        .populate('business', 'name slug verificationStatus')
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    res.json({
      success: true,
      data: {
        stats: {
          businessCount: enriched.length,
          openDisputes,
          totalReviews,
          pendingClaims: claims.filter((c) => c.status === CLAIM_STATUS.PENDING).length,
        },
        businesses: enriched,
        claims,
        verifications,
      },
    });
  })
);

// Load full editable management bundle for a single authorized business
router.get(
  '/businesses/:businessId/manage',
  requireAuth,
  requireBusinessManager,
  asyncHandler(async (req, res) => {
    const id = req.business._id;
    const [weeklyHours, specialHours, menus, menuItems, photos, reviews, disputes, priceHistory, verifications] =
      await Promise.all([
        BusinessHour.find({ business: id }).sort({ dayOfWeek: 1 }).lean(),
        SpecialHour.find({ business: id }).sort({ date: 1 }).lean(),
        Menu.find({ business: id }).sort({ sortOrder: 1, title: 1 }).lean(),
        MenuItem.find({ business: id }).sort({ name: 1 }).lean(),
        BusinessPhoto.find({ business: id }).sort({ createdAt: -1 }).lean(),
        Review.find({ business: id }).populate('author', 'name').sort({ createdAt: -1 }).lean(),
        Dispute.find({ business: id }).sort({ createdAt: -1 }).lean(),
        PriceHistory.find({ business: id }).sort({ changedAt: -1 }).limit(30).lean(),
        BusinessVerification.find({ business: id }).sort({ createdAt: -1 }).lean(),
      ]);

    res.json({
      success: true,
      data: {
        business: { ...req.business.toObject(), id: String(req.business._id) },
        weeklyHours,
        specialHours,
        menus,
        menuItems,
        photos,
        reviews,
        disputes,
        priceHistory,
        verifications,
      },
    });
  })
);

const claimSchema = z.object({
  businessId: z.string().regex(/^[a-fA-F0-9]{24}$/),
  relationship: z.string().trim().min(2).max(80),
  contactPhone: z.string().trim().max(20).optional().default(''),
  message: z.string().trim().min(10, 'Explain your connection to this business.').max(1000),
  evidenceNotes: z.string().trim().max(1000).optional().default(''),
});

// Submit a claim on an existing unowned/community-added business
router.post(
  '/claims',
  requireAuth,
  validate({ body: claimSchema }),
  asyncHandler(async (req, res) => {
    const data = req.validatedBody;
    const business = await Business.findById(data.businessId);
    if (!business) throw ApiError.notFound('Business not found.');

    if (business.owner && String(business.owner) === String(req.user._id)) {
      throw ApiError.conflict('You already manage this business.');
    }

    const existingPending = await BusinessClaim.findOne({
      business: business._id,
      claimant: req.user._id,
      status: { $in: [CLAIM_STATUS.PENDING, CLAIM_STATUS.UNDER_REVIEW] },
    });
    if (existingPending) {
      throw ApiError.conflict('You already have a pending claim for this business.');
    }

    const claim = await BusinessClaim.create({
      business: business._id,
      claimant: req.user._id,
      relationship: data.relationship,
      contactPhone: data.contactPhone,
      message: data.message,
      evidenceNotes: data.evidenceNotes,
      status: CLAIM_STATUS.PENDING,
    });

    res.status(201).json({
      success: true,
      data: {
        claim,
        message: 'Business claim submitted for administrator review.',
      },
    });
  })
);

const verificationSchema = z.object({
  requestedStatus: z.enum([
    VERIFICATION_STATUS.INFORMATION_VERIFIED,
    VERIFICATION_STATUS.OWNER_VERIFIED,
  ]),
  evidenceType: z.enum([
    'STOREFRONT_PHOTO',
    'MENU_BOARD_PHOTO',
    'UTILITY_OR_RENT_RECEIPT',
    'FSSAI_OR_LICENSE',
    'PHONE_CALLBACK',
  ]),
  evidenceSummary: z.string().trim().min(10, 'Describe your verification evidence.').max(1000),
});

// Request ownership / information verification (flexible evidence for small street vendors!)
router.post(
  '/businesses/:businessId/verification-requests',
  requireAuth,
  requireBusinessManager,
  validate({ body: verificationSchema }),
  asyncHandler(async (req, res) => {
    const business = req.business;
    const data = req.validatedBody;

    const pending = await BusinessVerification.findOne({
      business: business._id,
      decision: 'PENDING',
    });
    if (pending) {
      throw ApiError.conflict('A verification request for this business is already pending review.');
    }

    const previousStatus = business.verificationStatus;
    const requestDoc = await BusinessVerification.create({
      business: business._id,
      requestedBy: req.user._id,
      previousStatus,
      requestedStatus: data.requestedStatus,
      evidenceType: data.evidenceType,
      evidenceSummary: data.evidenceSummary,
      decision: 'PENDING',
    });

    business.verificationStatus = VERIFICATION_STATUS.UNDER_REVIEW;
    await business.save();

    res.status(201).json({
      success: true,
      data: {
        verificationRequest: requestDoc,
        message:
          'Verification request submitted. Small street-food stalls can use storefront or menu-board photos instead of formal company documents.',
      },
    });
  })
);

export default router;
