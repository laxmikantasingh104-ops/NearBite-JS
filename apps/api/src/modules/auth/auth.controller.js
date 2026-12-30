import bcrypt from 'bcryptjs';
import * as OTPAuth from 'otpauth';
import QRCode from 'qrcode';
import { ROLES } from '@nearbite/shared';
import { env } from '../../config/env.js';
import { Session, User } from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import {
  generateOpaqueToken,
  hashToken,
  signAccessToken,
  signMfaTempToken,
  signRefreshToken,
  verifyMfaTempToken,
  verifyRefreshToken,
} from '../../utils/tokens.js';
import { sendPasswordResetEmail, sendVerificationEmail } from '../../services/emailService.js';
import { recordAuditLog } from '../../services/auditService.js';
import {
  ACCESS_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
} from '../../middleware/auth.js';

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function cookieOptions(httpOnly = true, maxAge = REFRESH_TTL_MS) {
  return {
    httpOnly,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    domain: env.COOKIE_DOMAIN || undefined,
    maxAge,
    path: '/',
  };
}

async function issueSessionAndCookies(user, req, res) {
  const csrfToken = generateOpaqueToken(24);
  const refreshJti = generateOpaqueToken(16);
  const refreshToken = signRefreshToken({ sub: String(user._id), jti: refreshJti });

  const session = await Session.create({
    user: user._id,
    refreshTokenHash: hashToken(refreshToken),
    csrfTokenHash: hashToken(csrfToken),
    userAgent: (req.get('user-agent') || '').slice(0, 300),
    ipAddress: req.ip || '',
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
  });

  const accessToken = signAccessToken({
    sub: String(user._id),
    role: user.role,
    sid: String(session._id),
  });

  res.cookie(ACCESS_COOKIE_NAME, accessToken, cookieOptions(true, 15 * 60 * 1000));
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, cookieOptions(true, REFRESH_TTL_MS));
  res.cookie(CSRF_COOKIE_NAME, csrfToken, cookieOptions(false, REFRESH_TTL_MS));

  return { accessToken, csrfToken };
}

function clearAuthCookies(res) {
  const clearOpts = {
    path: '/',
    domain: env.COOKIE_DOMAIN || undefined,
    sameSite: env.COOKIE_SAME_SITE,
    secure: env.COOKIE_SECURE,
  };
  res.clearCookie(ACCESS_COOKIE_NAME, clearOpts);
  res.clearCookie(REFRESH_COOKIE_NAME, clearOpts);
  res.clearCookie(CSRF_COOKIE_NAME, clearOpts);
}

function createTotp(secretBase32, email) {
  return new OTPAuth.TOTP({
    issuer: 'NearBite',
    label: email,
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(secretBase32),
  });
}

export async function register(req, res) {
  const { name, email, password, phone, accountType } = req.validatedBody;

  const existing = await User.findOne({ email });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists.');
  }

  // Strictly enforce non-admin roles on public registration
  const safeRole = accountType === 'OWNER' ? ROLES.OWNER : ROLES.CUSTOMER;
  const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
  const rawVerifyToken = generateOpaqueToken(32);

  const user = await User.create({
    name,
    email,
    phone,
    passwordHash,
    role: safeRole,
    isEmailVerified: false,
    emailVerificationTokenHash: hashToken(rawVerifyToken),
    emailVerificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  const verifyUrl = `${env.FRONTEND_URL}/verify-email?token=${encodeURIComponent(rawVerifyToken)}`;
  await sendVerificationEmail(user, verifyUrl).catch((err) => {
    console.error('[Email] Verification send failed:', err.message);
  });

  const { accessToken, csrfToken } = await issueSessionAndCookies(user, req, res);

  await recordAuditLog({
    actorId: user._id,
    actorRole: user.role,
    action: 'USER_REGISTERED',
    targetType: 'User',
    targetId: user._id,
    summary: `New ${user.role} account registered`,
    req,
  });

  res.status(201).json({
    success: true,
    data: {
      user: user.toSafeJSON(),
      accessToken,
      csrfToken,
      message: 'Account created! Please check your email to verify your address.',
      ...(env.NODE_ENV === 'test' ? { devVerifyToken: rawVerifyToken } : {}),
    },
  });
}

export async function login(req, res) {
  const { email, password } = req.validatedBody;
  const user = await User.findOne({ email }).select(
    '+passwordHash +failedLoginAttempts +lockUntil +mfaSecret'
  );

  if (!user) {
    throw ApiError.unauthorized('Invalid email or password.');
  }

  if (!user.isActive) {
    throw ApiError.forbidden('Your account has been deactivated. Contact support.');
  }

  if (user.lockUntil && user.lockUntil > new Date()) {
    const mins = Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000);
    throw ApiError.tooManyRequests(
      `Account temporarily locked due to failed attempts. Try again in ${mins} minute(s).`
    );
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
    if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
      user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
      user.failedLoginAttempts = 0;
    }
    await user.save();
    throw ApiError.unauthorized('Invalid email or password.');
  }

  user.failedLoginAttempts = 0;
  user.lockUntil = null;

  // If MFA is enabled (required practice for admins), require TOTP second factor
  if (user.mfaEnabled && user.mfaSecret) {
    await user.save();
    const mfaToken = signMfaTempToken(user._id);
    return res.json({
      success: true,
      data: {
        mfaRequired: true,
        mfaToken,
        message: 'Enter the 6-digit code from your authenticator app.',
      },
    });
  }

  user.lastLoginAt = new Date();
  await user.save();

  const { accessToken, csrfToken } = await issueSessionAndCookies(user, req, res);

  return res.json({
    success: true,
    data: {
      user: user.toSafeJSON(),
      accessToken,
      csrfToken,
    },
  });
}

export async function verifyMfaLogin(req, res) {
  const { mfaToken, code } = req.validatedBody;
  let payload;
  try {
    payload = verifyMfaTempToken(mfaToken);
  } catch {
    throw ApiError.unauthorized('MFA challenge expired. Please sign in again.');
  }

  if (payload.scope !== 'mfa_pending') {
    throw ApiError.unauthorized('Invalid MFA challenge token.');
  }

  const user = await User.findById(payload.sub).select('+mfaSecret');
  if (!user || !user.isActive || !user.mfaEnabled || !user.mfaSecret) {
    throw ApiError.unauthorized('MFA is not active for this account.');
  }

  const totp = createTotp(user.mfaSecret, user.email);
  const delta = totp.validate({ token: code, window: 1 });
  if (delta === null) {
    throw ApiError.unauthorized('Invalid authenticator code.');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const { accessToken, csrfToken } = await issueSessionAndCookies(user, req, res);

  return res.json({
    success: true,
    data: {
      user: user.toSafeJSON(),
      accessToken,
      csrfToken,
    },
  });
}

export async function setupMfa(req, res) {
  const user = await User.findById(req.user._id).select('+mfaPendingSecret');
  const secret = new OTPAuth.Secret({ size: 20 });
  const base32 = secret.base32;

  user.mfaPendingSecret = base32;
  await user.save();

  const totp = createTotp(base32, user.email);
  const otpauthUri = totp.toString();
  const qrDataUrl = await QRCode.toDataURL(otpauthUri);

  res.json({
    success: true,
    data: {
      secret: base32,
      otpauthUri,
      qrDataUrl,
      message: 'Scan this QR code in your authenticator app and confirm with a 6-digit code.',
    },
  });
}

export async function enableMfa(req, res) {
  const { code } = req.validatedBody;
  const user = await User.findById(req.user._id).select('+mfaPendingSecret +mfaSecret');
  if (!user.mfaPendingSecret) {
    throw ApiError.badRequest('Start MFA setup first before confirming.');
  }

  const totp = createTotp(user.mfaPendingSecret, user.email);
  const delta = totp.validate({ token: code, window: 1 });
  if (delta === null) {
    throw ApiError.badRequest('Invalid authenticator code. Please try again.');
  }

  user.mfaSecret = user.mfaPendingSecret;
  user.mfaPendingSecret = null;
  user.mfaEnabled = true;
  await user.save();

  await recordAuditLog({
    actorId: user._id,
    actorRole: user.role,
    action: 'MFA_ENABLED',
    targetType: 'User',
    targetId: user._id,
    summary: 'User enabled TOTP multi-factor authentication',
    req,
  });

  res.json({
    success: true,
    data: { user: user.toSafeJSON(), message: 'Multi-factor authentication enabled.' },
  });
}

export async function refresh(req, res) {
  const rawRefresh = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!rawRefresh) {
    throw ApiError.unauthorized('Refresh session missing. Please sign in again.');
  }

  let payload;
  try {
    payload = verifyRefreshToken(rawRefresh);
  } catch {
    clearAuthCookies(res);
    throw ApiError.unauthorized('Refresh token expired. Please sign in again.');
  }

  const tokenHash = hashToken(rawRefresh);
  const session = await Session.findOne({ refreshTokenHash: tokenHash, revokedAt: null });
  if (!session || session.expiresAt < new Date()) {
    clearAuthCookies(res);
    throw ApiError.unauthorized('Session is no longer valid.');
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) {
    clearAuthCookies(res);
    throw ApiError.unauthorized('Account unavailable.');
  }

  // Rotate refresh token
  session.revokedAt = new Date();
  await session.save();

  const { accessToken, csrfToken } = await issueSessionAndCookies(user, req, res);
  res.json({
    success: true,
    data: { user: user.toSafeJSON(), accessToken, csrfToken },
  });
}

export async function logout(req, res) {
  const rawRefresh = req.cookies?.[REFRESH_COOKIE_NAME];
  if (rawRefresh) {
    await Session.updateOne(
      { refreshTokenHash: hashToken(rawRefresh) },
      { $set: { revokedAt: new Date() } }
    );
  }
  if (req.sessionId) {
    await Session.updateOne({ _id: req.sessionId }, { $set: { revokedAt: new Date() } });
  }
  clearAuthCookies(res);
  res.json({ success: true, data: { message: 'Signed out successfully.' } });
}

export async function me(req, res) {
  res.json({
    success: true,
    data: {
      user: req.user.toSafeJSON(),
      csrfToken: req.cookies?.[CSRF_COOKIE_NAME] || null,
    },
  });
}

export async function updateProfile(req, res) {
  const updates = {};
  if (req.validatedBody.name !== undefined) updates.name = req.validatedBody.name;
  if (req.validatedBody.phone !== undefined) updates.phone = req.validatedBody.phone;

  const user = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true });
  res.json({ success: true, data: { user: user.toSafeJSON() } });
}

export async function verifyEmail(req, res) {
  const { token } = req.validatedBody;
  const user = await User.findOne({
    emailVerificationTokenHash: hashToken(token),
    emailVerificationExpiresAt: { $gt: new Date() },
  }).select('+emailVerificationTokenHash +emailVerificationExpiresAt');

  if (!user) {
    throw ApiError.badRequest('Verification link is invalid or has expired.');
  }

  user.isEmailVerified = true;
  user.emailVerificationTokenHash = null;
  user.emailVerificationExpiresAt = null;
  await user.save();

  res.json({
    success: true,
    data: {
      message: 'Email verified successfully. Note: email verification does not grant business ownership verification.',
    },
  });
}

export async function forgotPassword(req, res) {
  const { email } = req.validatedBody;
  const user = await User.findOne({ email }).select(
    '+passwordResetTokenHash +passwordResetExpiresAt'
  );

  let devResetToken;
  if (user && user.isActive) {
    const rawToken = generateOpaqueToken(32);
    user.passwordResetTokenHash = hashToken(rawToken);
    user.passwordResetExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();

    const resetUrl = `${env.FRONTEND_URL}/reset-password?token=${encodeURIComponent(rawToken)}`;
    await sendPasswordResetEmail(user, resetUrl).catch((err) => {
      console.error('[Email] Password reset send failed:', err.message);
    });
    if (env.NODE_ENV === 'test') devResetToken = rawToken;
  }

  // Always return generic message to prevent email enumeration
  res.json({
    success: true,
    data: {
      message: 'If an account exists for that email, a password reset link has been sent.',
      ...(devResetToken ? { devResetToken } : {}),
    },
  });
}

export async function resetPassword(req, res) {
  const { token, password } = req.validatedBody;
  const user = await User.findOne({
    passwordResetTokenHash: hashToken(token),
    passwordResetExpiresAt: { $gt: new Date() },
  }).select('+passwordHash +passwordResetTokenHash +passwordResetExpiresAt');

  if (!user) {
    throw ApiError.badRequest('Password reset link is invalid or has expired.');
  }

  user.passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
  user.passwordResetTokenHash = null;
  user.passwordResetExpiresAt = null;
  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  await user.save();

  // Revoke all existing sessions on password reset
  await Session.updateMany({ user: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });

  clearAuthCookies(res);
  res.json({
    success: true,
    data: { message: 'Password updated successfully. Please sign in with your new password.' },
  });
}
