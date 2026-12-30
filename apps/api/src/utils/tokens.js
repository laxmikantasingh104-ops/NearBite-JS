import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function generateOpaqueToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function safeCompareHex(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
  } catch {
    return false;
  }
}

export function signAccessToken(payload) {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    issuer: 'nearbite-api',
    audience: 'nearbite-web',
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET, {
    issuer: 'nearbite-api',
    audience: 'nearbite-web',
  });
}

export function signRefreshToken(payload) {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
    issuer: 'nearbite-api',
    audience: 'nearbite-web',
  });
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, env.JWT_REFRESH_SECRET, {
    issuer: 'nearbite-api',
    audience: 'nearbite-web',
  });
}

export function signMfaTempToken(userId) {
  return jwt.sign({ sub: String(userId), scope: 'mfa_pending' }, env.JWT_ACCESS_SECRET, {
    expiresIn: '5m',
    issuer: 'nearbite-api',
    audience: 'nearbite-mfa',
  });
}

export function verifyMfaTempToken(token) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET, {
    issuer: 'nearbite-api',
    audience: 'nearbite-mfa',
  });
}
