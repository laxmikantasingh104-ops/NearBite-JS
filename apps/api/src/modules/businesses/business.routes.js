import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { optionalAuth, requireAuth, requireBusinessManager } from '../../middleware/auth.js';
import { writeLimiter } from '../../middleware/rateLimiters.js';
import { validate } from '../../middleware/validate.js';
import {
  createBusiness,
  deleteSpecialHour,
  getBusinessBySlug,
  searchBusinesses,
  updateBusiness,
  updateClosureStatus,
  updateWeeklyHours,
  upsertSpecialHour,
} from './business.controller.js';
import {
  closureSchema,
  createBusinessSchema,
  specialHourSchema,
  updateBusinessSchema,
  weeklyHoursSchema,
} from './business.validators.js';

const router = Router();

// Public discovery & search (optionalAuth enriches isFavorited)
router.get('/', optionalAuth, asyncHandler(searchBusinesses));
router.get('/slug/:slug', optionalAuth, asyncHandler(getBusinessBySlug));

// Authenticated creation & owner-authorized mutations
router.post(
  '/',
  requireAuth,
  writeLimiter,
  validate({ body: createBusinessSchema }),
  asyncHandler(createBusiness)
);
router.patch(
  '/:businessId',
  requireAuth,
  requireBusinessManager,
  validate({ body: updateBusinessSchema }),
  asyncHandler(updateBusiness)
);
router.put(
  '/:businessId/hours',
  requireAuth,
  requireBusinessManager,
  validate({ body: weeklyHoursSchema }),
  asyncHandler(updateWeeklyHours)
);
router.post(
  '/:businessId/special-hours',
  requireAuth,
  requireBusinessManager,
  validate({ body: specialHourSchema }),
  asyncHandler(upsertSpecialHour)
);
router.delete(
  '/:businessId/special-hours/:specialHourId',
  requireAuth,
  requireBusinessManager,
  asyncHandler(deleteSpecialHour)
);
router.patch(
  '/:businessId/closure',
  requireAuth,
  requireBusinessManager,
  validate({ body: closureSchema }),
  asyncHandler(updateClosureStatus)
);

export default router;
