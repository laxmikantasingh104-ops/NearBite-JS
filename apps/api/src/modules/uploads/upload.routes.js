import { Router } from 'express';
import { Business, BusinessPhoto } from '../../models/index.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { requireAuth, requireBusinessManager } from '../../middleware/auth.js';
import { imageUploadMiddleware } from '../../middleware/upload.js';
import { validateUploadedImage } from '../../utils/imageValidator.js';
import { deleteStoredFile, uploadImage } from '../../services/storageService.js';
import { ApiError } from '../../utils/ApiError.js';

const router = Router();

router.post(
  '/businesses/:businessId/photos',
  requireAuth,
  requireBusinessManager,
  imageUploadMiddleware.single('photo'),
  asyncHandler(async (req, res) => {
    const validated = validateUploadedImage(req.file);

    const stored = await uploadImage({
      buffer: req.file.buffer,
      mimeType: validated.mimeType,
      safeFilename: validated.safeFilename,
      folder: 'businesses',
      isPrivate: false,
    });

    const allowedTypes = ['COVER', 'FOOD', 'MENU_BOARD', 'EXTERIOR', 'INTERIOR', 'OTHER'];
    const requestedType = String(req.body.photoType || 'FOOD').toUpperCase();
    const photoType = allowedTypes.includes(requestedType) ? requestedType : 'FOOD';
    const caption = String(req.body.caption || '').trim().slice(0, 200);

    const photo = await BusinessPhoto.create({
      business: req.business._id,
      uploadedBy: req.user._id,
      url: stored.url,
      storageKey: stored.key,
      storageProvider: stored.provider,
      mimeType: validated.mimeType,
      width: validated.width,
      height: validated.height,
      sizeBytes: validated.sizeBytes,
      caption,
      photoType,
      isApproved: true,
    });

    // If explicitly marked COVER or business has no cover photo yet, set it
    if (photoType === 'COVER' || !req.business.coverPhotoUrl) {
      await Business.updateOne(
        { _id: req.business._id },
        { $set: { coverPhotoUrl: stored.url, coverPhotoAlt: caption || req.business.name } }
      );
    }

    res.status(201).json({ success: true, data: { photo } });
  })
);

router.delete(
  '/businesses/:businessId/photos/:photoId',
  requireAuth,
  requireBusinessManager,
  asyncHandler(async (req, res) => {
    const photo = await BusinessPhoto.findOneAndDelete({
      _id: req.params.photoId,
      business: req.business._id,
    });
    if (!photo) throw ApiError.notFound('Photo not found.');

    await deleteStoredFile(photo.storageKey, photo.storageProvider, false);

    if (req.business.coverPhotoUrl === photo.url) {
      const nextPhoto = await BusinessPhoto.findOne({ business: req.business._id }).sort({ createdAt: -1 });
      await Business.updateOne(
        { _id: req.business._id },
        { $set: { coverPhotoUrl: nextPhoto?.url || '' } }
      );
    }

    res.json({ success: true, data: { message: 'Photo deleted.' } });
  })
);

export default router;
