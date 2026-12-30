import { Router } from 'express';
import { z } from 'zod';
import {
  BUSINESS_STATUS_VALUES,
  CLAIM_STATUS,
  DISPUTE_STATUS,
  MODERATION_STATUS_VALUES,
  ROLES,
  SUGGESTION_STATUS,
  VERIFICATION_STATUS_VALUES,
  slugifyText,
} from '@nearbite/shared';
import {
  AuditLog,
  Business,
  BusinessClaim,
  BusinessVerification,
  Category,
  CategorySuggestion,
  Dispute,
  FoodType,
  Report,
  Review,
  User,
} from '../../models/index.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ApiError } from '../../utils/ApiError.js';
import { createNotification, recordAuditLog, recordBusinessChange } from '../../services/auditService.js';
import { recomputeBusinessRating } from '../businesses/business.service.js';
import { parsePagination } from '../../utils/sanitize.js';

const router = Router();

// Every admin route requires BOTH authentication AND strict ADMIN role
router.use(requireAuth, requireRole(ROLES.ADMIN));

// 1. Overview KPIs
router.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    const [
      totalUsers,
      totalBusinesses,
      pendingClaims,
      pendingVerifications,
      openReports,
      openDisputes,
      pendingSuggestions,
      flaggedReviews,
      recentAudits,
    ] = await Promise.all([
      User.countDocuments(),
      Business.countDocuments(),
      BusinessClaim.countDocuments({ status: { $in: ['PENDING', 'UNDER_REVIEW'] } }),
      BusinessVerification.countDocuments({ decision: 'PENDING' }),
      Report.countDocuments({ status: { $in: ['OPEN', 'ESCALATED'] } }),
      Dispute.countDocuments({ status: { $in: ['OPEN', 'OWNER_RESPONDED', 'UNDER_REVIEW'] } }),
      CategorySuggestion.countDocuments({ status: 'PENDING' }),
      Review.countDocuments({ $or: [{ moderationStatus: 'FLAGGED' }, { flaggedCount: { $gt: 0 } }] }),
      AuditLog.find().sort({ createdAt: -1 }).limit(10).populate('actor', 'name email role').lean(),
    ]);

    res.json({
      success: true,
      data: {
        stats: {
          totalUsers,
          totalBusinesses,
          pendingClaims,
          pendingVerifications,
          openReports,
          openDisputes,
          pendingSuggestions,
          flaggedReviews,
        },
        recentAudits,
      },
    });
  })
);

// 2. Businesses management (verification, suspension, featured)
router.get(
  '/businesses',
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query, 20, 100);
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.verificationStatus) filter.verificationStatus = req.query.verificationStatus;

    const [items, total] = await Promise.all([
      Business.find(filter)
        .populate('category', 'name slug')
        .populate('owner', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Business.countDocuments(filter),
    ]);
    res.json({
      success: true,
      data: { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } },
    });
  })
);

router.patch(
  '/businesses/:businessId',
  validate({
    body: z.object({
      status: z.enum(BUSINESS_STATUS_VALUES).optional(),
      verificationStatus: z.enum(VERIFICATION_STATUS_VALUES).optional(),
      isFeatured: z.boolean().optional(),
      suspensionReason: z.string().trim().max(300).optional(),
      note: z.string().trim().max(400).optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const business = await Business.findById(req.params.businessId);
    if (!business) throw ApiError.notFound('Business not found.');
    const data = req.validatedBody;
    const prev = { status: business.status, verificationStatus: business.verificationStatus };

    if (data.status !== undefined) business.status = data.status;
    if (data.verificationStatus !== undefined) business.verificationStatus = data.verificationStatus;
    if (data.isFeatured !== undefined) business.isFeatured = data.isFeatured;
    if (data.suspensionReason !== undefined) business.suspensionReason = data.suspensionReason;
    await business.save();

    await recordAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'ADMIN_BUSINESS_UPDATED',
      targetType: 'Business',
      targetId: business._id,
      summary: `Admin updated "${business.name}" (${data.note || 'status/verification change'})`,
      metadata: { previous: prev, next: { status: business.status, verificationStatus: business.verificationStatus } },
      req,
    });

    await recordBusinessChange({
      businessId: business._id,
      changedBy: req.user._id,
      changeType: 'VERIFICATION_CHANGED',
      summary: data.note || `Admin updated status to ${business.status} / ${business.verificationStatus}`,
      previousValue: prev,
      newValue: { status: business.status, verificationStatus: business.verificationStatus },
    });

    res.json({ success: true, data: { business } });
  })
);

// Potential duplicate businesses detector (same city + similar name)
router.get(
  '/duplicates',
  asyncHandler(async (_req, res) => {
    const businesses = await Business.find({ status: { $ne: 'SUSPENDED' } })
      .select('name slug address location verificationStatus createdAt')
      .lean();
    const groups = new Map();
    for (const b of businesses) {
      const key = `${slugifyText(b.address?.city || '')}::${slugifyText(b.name || '')}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(b);
    }
    const duplicates = [...groups.values()].filter((g) => g.length > 1);
    res.json({ success: true, data: { duplicates } });
  })
);

// 3. Business Claims
router.get(
  '/claims',
  asyncHandler(async (_req, res) => {
    const claims = await BusinessClaim.find()
      .populate('business', 'name slug address verificationStatus owner')
      .populate('claimant', 'name email phone isEmailVerified role')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    res.json({ success: true, data: { claims } });
  })
);

router.post(
  '/claims/:claimId/review',
  validate({
    body: z.object({
      decision: z.enum(['APPROVED', 'REJECTED']),
      reviewNotes: z.string().trim().max(1000).optional().default(''),
      grantOwnerVerified: z.boolean().optional().default(false),
    }),
  }),
  asyncHandler(async (req, res) => {
    const claim = await BusinessClaim.findById(req.params.claimId);
    if (!claim) throw ApiError.notFound('Claim not found.');

    claim.status = req.validatedBody.decision === 'APPROVED' ? CLAIM_STATUS.APPROVED : CLAIM_STATUS.REJECTED;
    claim.reviewedBy = req.user._id;
    claim.reviewedAt = new Date();
    claim.reviewNotes = req.validatedBody.reviewNotes;
    await claim.save();

    if (req.validatedBody.decision === 'APPROVED') {
      const update = { owner: claim.claimant };
      if (req.validatedBody.grantOwnerVerified) {
        update.verificationStatus = 'OWNER_VERIFIED';
      }
      await Business.updateOne({ _id: claim.business }, { $set: update });
      await User.updateOne(
        { _id: claim.claimant, role: ROLES.CUSTOMER },
        { $set: { role: ROLES.OWNER } }
      );
    }

    await createNotification({
      userId: claim.claimant,
      type: 'CLAIM',
      title: `Business claim ${req.validatedBody.decision.toLowerCase()}`,
      message: req.validatedBody.reviewNotes || `Your claim was ${req.validatedBody.decision.toLowerCase()}.`,
      link: '/owner',
    });

    await recordAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: `CLAIM_${req.validatedBody.decision}`,
      targetType: 'BusinessClaim',
      targetId: claim._id,
      summary: `Admin ${req.validatedBody.decision.toLowerCase()} claim for business ${claim.business}`,
      req,
    });

    res.json({ success: true, data: { claim } });
  })
);

// 4. Verification Requests
router.get(
  '/verifications',
  asyncHandler(async (_req, res) => {
    const requests = await BusinessVerification.find()
      .populate('business', 'name slug verificationStatus address')
      .populate('requestedBy', 'name email role')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    res.json({ success: true, data: { requests } });
  })
);

router.post(
  '/verifications/:requestId/review',
  validate({
    body: z.object({
      decision: z.enum(['APPROVED', 'REJECTED']),
      reviewNotes: z.string().trim().max(1000).optional().default(''),
    }),
  }),
  asyncHandler(async (req, res) => {
    const verReq = await BusinessVerification.findById(req.params.requestId);
    if (!verReq) throw ApiError.notFound('Verification request not found.');

    const nextStatus =
      req.validatedBody.decision === 'APPROVED' ? verReq.requestedStatus : verReq.previousStatus;

    verReq.decision = req.validatedBody.decision;
    verReq.resultingStatus = nextStatus;
    verReq.reviewedBy = req.user._id;
    verReq.reviewedAt = new Date();
    verReq.reviewNotes = req.validatedBody.reviewNotes;
    await verReq.save();

    await Business.updateOne({ _id: verReq.business }, { $set: { verificationStatus: nextStatus } });

    await createNotification({
      userId: verReq.requestedBy,
      type: 'VERIFICATION',
      title: `Verification ${req.validatedBody.decision.toLowerCase()}`,
      message: `Business verification status is now ${nextStatus.replace(/_/g, ' ')}.`,
      link: '/owner',
    });

    await recordAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: `VERIFICATION_${req.validatedBody.decision}`,
      targetType: 'BusinessVerification',
      targetId: verReq._id,
      summary: `Verification set to ${nextStatus} for business ${verReq.business}`,
      req,
    });

    res.json({ success: true, data: { request: verReq } });
  })
);

// 5. Reports & Disputes
router.get(
  '/disputes',
  asyncHandler(async (_req, res) => {
    const disputes = await Dispute.find()
      .populate('business', 'name slug')
      .populate('openedBy', 'name email')
      .populate('report', 'reportType reportedPrice status description')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    res.json({ success: true, data: { disputes } });
  })
);

router.post(
  '/disputes/:disputeId/resolve',
  validate({
    body: z.object({
      status: z.enum([DISPUTE_STATUS.UNDER_REVIEW, DISPUTE_STATUS.RESOLVED, DISPUTE_STATUS.CLOSED]),
      decision: z.string().trim().min(5).max(1000),
    }),
  }),
  asyncHandler(async (req, res) => {
    const dispute = await Dispute.findById(req.params.disputeId);
    if (!dispute) throw ApiError.notFound('Dispute not found.');

    dispute.status = req.validatedBody.status;
    dispute.adminResolution = {
      decision: req.validatedBody.decision,
      reviewedBy: req.user._id,
      reviewedAt: new Date(),
    };
    await dispute.save();

    if (dispute.report && ['RESOLVED', 'CLOSED'].includes(req.validatedBody.status)) {
      await Report.updateOne(
        { _id: dispute.report },
        {
          $set: {
            status: 'RESOLVED',
            resolutionNote: req.validatedBody.decision,
            resolvedBy: req.user._id,
            resolvedAt: new Date(),
          },
        }
      );
    }

    await recordAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'DISPUTE_RESOLVED',
      targetType: 'Dispute',
      targetId: dispute._id,
      summary: `Admin set dispute status to ${req.validatedBody.status}`,
      req,
    });

    res.json({ success: true, data: { dispute } });
  })
);

// 6. Review moderation
router.get(
  '/reviews',
  asyncHandler(async (_req, res) => {
    const reviews = await Review.find()
      .populate('business', 'name slug')
      .populate('author', 'name email')
      .sort({ flaggedCount: -1, createdAt: -1 })
      .limit(100)
      .lean();
    res.json({ success: true, data: { reviews } });
  })
);

router.patch(
  '/reviews/:reviewId/moderate',
  validate({
    body: z.object({
      moderationStatus: z.enum(MODERATION_STATUS_VALUES),
      moderationNote: z.string().trim().max(500).optional().default(''),
    }),
  }),
  asyncHandler(async (req, res) => {
    const review = await Review.findByIdAndUpdate(
      req.params.reviewId,
      {
        $set: {
          moderationStatus: req.validatedBody.moderationStatus,
          moderationNote: req.validatedBody.moderationNote,
        },
      },
      { new: true }
    );
    if (!review) throw ApiError.notFound('Review not found.');

    await recomputeBusinessRating(review.business);
    await recordAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'REVIEW_MODERATED',
      targetType: 'Review',
      targetId: review._id,
      summary: `Review moderation status changed to ${req.validatedBody.moderationStatus}`,
      req,
    });

    res.json({ success: true, data: { review } });
  })
);

// 7. Users management
router.get(
  '/users',
  asyncHandler(async (_req, res) => {
    const users = await User.find()
      .select('name email phone role isActive isEmailVerified mfaEnabled lastLoginAt createdAt')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    res.json({ success: true, data: { users } });
  })
);

router.patch(
  '/users/:userId',
  validate({
    body: z.object({
      isActive: z.boolean().optional(),
      role: z.enum([ROLES.CUSTOMER, ROLES.OWNER]).optional(), // Admin promotion only via CLI script for security
    }),
  }),
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.userId);
    if (!user) throw ApiError.notFound('User not found.');
    if (String(user._id) === String(req.user._id) && req.validatedBody.isActive === false) {
      throw ApiError.badRequest('You cannot deactivate your own admin account.');
    }

    if (req.validatedBody.isActive !== undefined) user.isActive = req.validatedBody.isActive;
    if (req.validatedBody.role !== undefined && user.role !== ROLES.ADMIN) {
      user.role = req.validatedBody.role;
    }
    await user.save();

    await recordAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'USER_UPDATED_BY_ADMIN',
      targetType: 'User',
      targetId: user._id,
      summary: `Admin updated user ${user.email}`,
      req,
    });

    res.json({ success: true, data: { user: user.toSafeJSON() } });
  })
);

// 8. Category CRUD & Food-Type suggestions
router.post(
  '/categories',
  validate({
    body: z.object({
      name: z.string().trim().min(2).max(50),
      description: z.string().trim().max(240).optional().default(''),
      icon: z.string().trim().max(40).optional().default('Utensils'),
    }),
  }),
  asyncHandler(async (req, res) => {
    const slug = slugifyText(req.validatedBody.name);
    const category = await Category.create({ ...req.validatedBody, slug });
    await recordAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'CATEGORY_CREATED',
      targetType: 'Category',
      targetId: category._id,
      summary: `Created category "${category.name}"`,
      req,
    });
    res.status(201).json({ success: true, data: { category } });
  })
);

router.get(
  '/suggestions',
  asyncHandler(async (_req, res) => {
    const suggestions = await CategorySuggestion.find()
      .populate('suggestedBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    res.json({ success: true, data: { suggestions } });
  })
);

router.post(
  '/suggestions/:suggestionId/review',
  validate({
    body: z.object({
      decision: z.enum(['APPROVED', 'REJECTED']),
      reviewNote: z.string().trim().max(400).optional().default(''),
    }),
  }),
  asyncHandler(async (req, res) => {
    const suggestion = await CategorySuggestion.findById(req.params.suggestionId);
    if (!suggestion) throw ApiError.notFound('Suggestion not found.');

    suggestion.status =
      req.validatedBody.decision === 'APPROVED' ? SUGGESTION_STATUS.APPROVED : SUGGESTION_STATUS.REJECTED;
    suggestion.reviewedBy = req.user._id;
    suggestion.reviewedAt = new Date();
    suggestion.reviewNote = req.validatedBody.reviewNote;
    await suggestion.save();

    let createdFoodType = null;
    if (req.validatedBody.decision === 'APPROVED') {
      const existing = await FoodType.findOne({ slug: suggestion.slug });
      if (!existing) {
        createdFoodType = await FoodType.create({
          name: suggestion.name,
          slug: suggestion.slug,
          approvedBy: req.user._id,
        });
      }
    }

    await recordAuditLog({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: `FOOD_TYPE_SUGGESTION_${req.validatedBody.decision}`,
      targetType: 'CategorySuggestion',
      targetId: suggestion._id,
      summary: `Food type suggestion "${suggestion.name}" ${req.validatedBody.decision.toLowerCase()}`,
      req,
    });

    res.json({ success: true, data: { suggestion, createdFoodType } });
  })
);

// 9. Audit Logs
router.get(
  '/audit-logs',
  asyncHandler(async (_req, res) => {
    const logs = await AuditLog.find()
      .populate('actor', 'name email role')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    res.json({ success: true, data: { logs } });
  })
);

export default router;
