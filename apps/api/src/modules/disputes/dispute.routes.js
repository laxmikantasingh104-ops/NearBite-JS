import { Router } from 'express';
import { z } from 'zod';
import { DISPUTE_STATUS, ROLES } from '@nearbite/shared';
import { Business, Dispute, DisputeEvidence } from '../../models/index.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { requireAuth } from '../../middleware/auth.js';
import { imageUploadMiddleware } from '../../middleware/upload.js';
import { validate } from '../../middleware/validate.js';
import { ApiError } from '../../utils/ApiError.js';
import { validateUploadedImage } from '../../utils/imageValidator.js';
import { readPrivateFile, uploadImage } from '../../services/storageService.js';

const router = Router();

async function ensureDisputeAccess(disputeId, user) {
  const dispute = await Dispute.findById(disputeId).populate('business', 'name slug owner authorizedManagers');
  if (!dispute) throw ApiError.notFound('Dispute not found.');

  const userId = String(user._id);
  const isAdmin = user.role === ROLES.ADMIN;
  const isReporter = String(dispute.openedBy) === userId;
  const isOwner = dispute.business?.owner && String(dispute.business.owner) === userId;
  const isManager = (dispute.business?.authorizedManagers || []).some((m) => String(m) === userId);

  if (!isAdmin && !isReporter && !isOwner && !isManager) {
    throw ApiError.forbidden('This dispute is private and you are not authorized to access it.');
  }
  return { dispute, isAdmin, isReporter, isOwner: isOwner || isManager };
}

router.get(
  '/:disputeId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { dispute } = await ensureDisputeAccess(req.params.disputeId, req.user);
    const evidence = await DisputeEvidence.find({ dispute: dispute._id })
      .sort({ createdAt: -1 })
      .select('uploaderRole mimeType sizeBytes note createdAt')
      .lean();
    res.json({ success: true, data: { dispute, evidence } });
  })
);

const ownerResponseSchema = z.object({
  text: z.string().trim().min(5, 'Response must be at least 5 characters.').max(1500),
});

router.post(
  '/:disputeId/owner-response',
  requireAuth,
  validate({ body: ownerResponseSchema }),
  asyncHandler(async (req, res) => {
    const { dispute, isOwner, isAdmin } = await ensureDisputeAccess(req.params.disputeId, req.user);
    if (!isOwner && !isAdmin) {
      throw ApiError.forbidden('Only the business owner can submit an owner response.');
    }

    dispute.ownerResponse = {
      text: req.validatedBody.text,
      respondedBy: req.user._id,
      respondedAt: new Date(),
    };
    if (dispute.status === DISPUTE_STATUS.OPEN) {
      dispute.status = DISPUTE_STATUS.OWNER_RESPONDED;
    }
    await dispute.save();

    res.json({ success: true, data: { dispute } });
  })
);

// Upload PRIVATE dispute evidence (never served publicly!)
router.post(
  '/:disputeId/evidence',
  requireAuth,
  imageUploadMiddleware.single('file'),
  asyncHandler(async (req, res) => {
    const { dispute } = await ensureDisputeAccess(req.params.disputeId, req.user);
    const validated = validateUploadedImage(req.file);

    const stored = await uploadImage({
      buffer: req.file.buffer,
      mimeType: validated.mimeType,
      safeFilename: validated.safeFilename,
      folder: 'disputes',
      isPrivate: true,
    });

    const evidence = await DisputeEvidence.create({
      dispute: dispute._id,
      uploadedBy: req.user._id,
      uploaderRole: req.user.role,
      storageKey: stored.key,
      storageProvider: stored.provider,
      mimeType: validated.mimeType,
      sizeBytes: validated.sizeBytes,
      note: String(req.body.note || '').slice(0, 500),
      isPrivate: true,
    });

    res.status(201).json({
      success: true,
      data: {
        evidence: {
          id: String(evidence._id),
          mimeType: evidence.mimeType,
          sizeBytes: evidence.sizeBytes,
          note: evidence.note,
          createdAt: evidence.createdAt,
        },
        message: 'Private evidence uploaded securely.',
      },
    });
  })
);

// Authorized streaming of private evidence
router.get(
  '/:disputeId/evidence/:evidenceId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { dispute } = await ensureDisputeAccess(req.params.disputeId, req.user);
    const evidence = await DisputeEvidence.findOne({
      _id: req.params.evidenceId,
      dispute: dispute._id,
    });
    if (!evidence) throw ApiError.notFound('Evidence not found.');

    const buffer = await readPrivateFile(evidence.storageKey, evidence.storageProvider);
    res.setHeader('Content-Type', evidence.mimeType);
    res.setHeader('Cache-Control', 'private, no-store');
    res.send(buffer);
  })
);

// List disputes for businesses owned by current user
router.get(
  '/owner/inbox',
  requireAuth,
  asyncHandler(async (req, res) => {
    const myBusinesses = await Business.find({
      $or: [{ owner: req.user._id }, { authorizedManagers: req.user._id }],
    })
      .select('_id')
      .lean();
    const ids = myBusinesses.map((b) => b._id);

    const disputes = await Dispute.find({ business: { $in: ids } })
      .populate('business', 'name slug')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, data: { disputes } });
  })
);

export default router;
