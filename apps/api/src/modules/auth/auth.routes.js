import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { requireAuth } from '../../middleware/auth.js';
import { authLimiter } from '../../middleware/rateLimiters.js';
import { validate } from '../../middleware/validate.js';
import {
  enableMfa,
  forgotPassword,
  login,
  logout,
  me,
  refresh,
  register,
  resetPassword,
  setupMfa,
  updateProfile,
  verifyEmail,
  verifyMfaLogin,
} from './auth.controller.js';
import {
  forgotPasswordSchema,
  loginSchema,
  mfaCodeSchema,
  mfaVerifyLoginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
  verifyEmailSchema,
} from './auth.validators.js';

const router = Router();

router.post('/register', authLimiter, validate({ body: registerSchema }), asyncHandler(register));
router.post('/login', authLimiter, validate({ body: loginSchema }), asyncHandler(login));
router.post('/mfa/verify-login', authLimiter, validate({ body: mfaVerifyLoginSchema }), asyncHandler(verifyMfaLogin));
router.post('/refresh', authLimiter, asyncHandler(refresh));
router.post('/logout', asyncHandler(logout));
router.post('/verify-email', validate({ body: verifyEmailSchema }), asyncHandler(verifyEmail));
router.post('/forgot-password', authLimiter, validate({ body: forgotPasswordSchema }), asyncHandler(forgotPassword));
router.post('/reset-password', authLimiter, validate({ body: resetPasswordSchema }), asyncHandler(resetPassword));

router.get('/me', requireAuth, asyncHandler(me));
router.patch('/me', requireAuth, validate({ body: updateProfileSchema }), asyncHandler(updateProfile));
router.post('/mfa/setup', requireAuth, asyncHandler(setupMfa));
router.post('/mfa/enable', requireAuth, validate({ body: mfaCodeSchema }), asyncHandler(enableMfa));

export default router;
