import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load apps/api/.env if present
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const isProd = process.env.NODE_ENV === 'production';

function parseList(value, fallback = []) {
  if (!value) return fallback;
  return String(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseBool(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  return String(value).toLowerCase() === 'true' || value === '1';
}

function parseNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  isProd,
  isTest: process.env.NODE_ENV === 'test',
  PORT: parseNumber(process.env.PORT, 5000),
  API_PREFIX: process.env.API_PREFIX || '/api/v1',
  TRUST_PROXY: parseNumber(process.env.TRUST_PROXY, 0),

  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nearbite',

  FRONTEND_ORIGINS: parseList(process.env.FRONTEND_URL, ['http://localhost:3000']),
  FRONTEND_URL: parseList(process.env.FRONTEND_URL, ['http://localhost:3000'])[0],

  COOKIE_SAME_SITE: process.env.COOKIE_SAME_SITE || (isProd ? 'none' : 'lax'),
  COOKIE_SECURE: parseBool(process.env.COOKIE_SECURE, isProd),
  COOKIE_DOMAIN: process.env.COOKIE_DOMAIN || undefined,

  JWT_ACCESS_SECRET:
    process.env.JWT_ACCESS_SECRET || 'dev-only-nearbite-access-secret-change-in-production-64ch',
  JWT_REFRESH_SECRET:
    process.env.JWT_REFRESH_SECRET || 'dev-only-nearbite-refresh-secret-change-in-production-64ch',
  JWT_ACCESS_EXPIRES_IN: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  BCRYPT_ROUNDS: Math.max(10, parseNumber(process.env.BCRYPT_ROUNDS, isProd ? 12 : 10)),

  RATE_LIMIT_WINDOW_MS: parseNumber(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
  RATE_LIMIT_MAX_REQUESTS: parseNumber(process.env.RATE_LIMIT_MAX_REQUESTS, 300),
  AUTH_RATE_LIMIT_MAX: parseNumber(process.env.AUTH_RATE_LIMIT_MAX, 25),

  EMAIL_PROVIDER: (process.env.EMAIL_PROVIDER || 'console').toLowerCase(),
  EMAIL_FROM: process.env.EMAIL_FROM || 'NearBite <no-reply@nearbite.local>',
  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: parseNumber(process.env.SMTP_PORT, 587),
  SMTP_SECURE: parseBool(process.env.SMTP_SECURE, false),
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  RESEND_API_KEY: process.env.RESEND_API_KEY || '',

  STORAGE_PROVIDER: (process.env.STORAGE_PROVIDER || 'local').toLowerCase(),
  LOCAL_UPLOAD_DIR: path.resolve(__dirname, '../../', process.env.LOCAL_UPLOAD_DIR || 'uploads'),
  LOCAL_PRIVATE_UPLOAD_DIR: path.resolve(
    __dirname,
    '../../',
    process.env.LOCAL_PRIVATE_UPLOAD_DIR || 'private-uploads'
  ),
  PUBLIC_API_BASE_URL: (process.env.PUBLIC_API_BASE_URL || 'http://localhost:5000').replace(/\/$/, ''),
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || '',
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || '',
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || '',
  S3_BUCKET: process.env.S3_BUCKET || '',
  S3_REGION: process.env.S3_REGION || '',
  S3_ACCESS_KEY_ID: process.env.S3_ACCESS_KEY_ID || '',
  S3_SECRET_ACCESS_KEY: process.env.S3_SECRET_ACCESS_KEY || '',
  S3_ENDPOINT: process.env.S3_ENDPOINT || '',

  GEOCODING_PROVIDER: (process.env.GEOCODING_PROVIDER || 'manual').toLowerCase(),
  GEOCODING_USER_AGENT: process.env.GEOCODING_USER_AGENT || 'NearBite/1.0',
  OPENCAGE_API_KEY: process.env.OPENCAGE_API_KEY || '',

  MAP_PROVIDER: process.env.MAP_PROVIDER || 'osm-dev',
  MAP_TILE_URL: process.env.MAP_TILE_URL || 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  MAP_TILE_ATTRIBUTION: process.env.MAP_TILE_ATTRIBUTION || '&copy; OpenStreetMap contributors',
  MAP_TILE_API_KEY: process.env.MAP_TILE_API_KEY || '',
};

export function validateProductionEnv() {
  if (!env.isProd) return;
  const errors = [];
  if (!process.env.MONGODB_URI) errors.push('MONGODB_URI is required in production.');
  if (!process.env.JWT_ACCESS_SECRET || process.env.JWT_ACCESS_SECRET.length < 32) {
    errors.push('JWT_ACCESS_SECRET must be set and at least 32 characters in production.');
  }
  if (!process.env.JWT_REFRESH_SECRET || process.env.JWT_REFRESH_SECRET.length < 32) {
    errors.push('JWT_REFRESH_SECRET must be set and at least 32 characters in production.');
  }
  if (env.JWT_ACCESS_SECRET === env.JWT_REFRESH_SECRET) {
    errors.push('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different.');
  }
  if (!process.env.FRONTEND_URL) {
    errors.push('FRONTEND_URL must be configured in production for strict CORS.');
  }
  if (errors.length > 0) {
    throw new Error(`Invalid production configuration:\n- ${errors.join('\n- ')}`);
  }
}
