import { ROLES } from '@nearbite/shared';
import { Business, User, Session } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { hashToken, safeCompareHex, verifyAccessToken } from '../utils/tokens.js';
import { isValidObjectIdString } from '../utils/sanitize.js';

export const ACCESS_COOKIE_NAME = 'nb_access';
export const REFRESH_COOKIE_NAME = 'nb_refresh';
export const CSRF_COOKIE_NAME = 'nb_csrf';

function extractAccessToken(req) {
  const authHeader = req.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return { token: authHeader.slice(7).trim(), source: 'header' };
  }
  if (req.cookies?.[ACCESS_COOKIE_NAME]) {
    return { token: req.cookies[ACCESS_COOKIE_NAME], source: 'cookie' };
  }
  return { token: null, source: null };
}

export async function optionalAuth(req, _res, next) {
  try {
    const { token, source } = extractAccessToken(req);
    if (!token) {
      req.user = null;
      return next();
    }
    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub);
    if (user && user.isActive) {
      req.user = user;
      req.authSource = source;
      req.sessionId = payload.sid || null;
    } else {
      req.user = null;
    }
    return next();
  } catch {
    req.user = null;
    return next();
  }
}

export async function requireAuth(req, _res, next) {
  try {
    const { token, source } = extractAccessToken(req);
    if (!token) {
      throw ApiError.unauthorized('Please sign in to continue.');
    }

    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub);
    if (!user || !user.isActive) {
      throw ApiError.unauthorized('Account is inactive or no longer exists.');
    }

    // Double-submit CSRF check for state-changing requests authenticated via cookies
    const method = req.method.toUpperCase();
    const isMutating = !['GET', 'HEAD', 'OPTIONS'].includes(method);
    if (source === 'cookie' && isMutating) {
      const csrfCookie = req.cookies?.[CSRF_COOKIE_NAME];
      const csrfHeader = req.get('x-csrf-token');
      if (!csrfCookie || !csrfHeader || !safeCompareHex(hashToken(csrfCookie), hashToken(csrfHeader))) {
        throw ApiError.forbidden('Invalid or missing CSRF token.', 'CSRF_INVALID');
      }
      if (payload.sid && isValidObjectIdString(payload.sid)) {
        const activeSession = await Session.findOne({ _id: payload.sid, revokedAt: null });
        if (!activeSession) {
          throw ApiError.unauthorized('Your session has been revoked. Please sign in again.');
        }
      }
    }

    req.user = user;
    req.authSource = source;
    req.sessionId = payload.sid || null;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized());
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(ApiError.forbidden('Insufficient permissions for this action.'));
    }
    return next();
  };
}

/**
 * Resource-level authorization check for business management.
 * Never trusts a client-provided businessId or role without loading from MongoDB.
 */
export async function requireBusinessManager(req, _res, next) {
  try {
    if (!req.user) {
      throw ApiError.unauthorized();
    }
    const businessId = req.params.businessId || req.params.id;
    if (!isValidObjectIdString(businessId)) {
      throw ApiError.badRequest('Invalid business identifier.');
    }

    const business = await Business.findById(businessId);
    if (!business) {
      throw ApiError.notFound('Business not found.');
    }

    const userId = String(req.user._id);
    const isAdmin = req.user.role === ROLES.ADMIN;
    const isOwner = business.owner && String(business.owner) === userId;
    const isManager = (business.authorizedManagers || []).some((m) => String(m) === userId);

    if (!isAdmin && !isOwner && !isManager) {
      throw ApiError.forbidden('You are not authorized to manage this business.');
    }

    req.business = business;
    next();
  } catch (err) {
    next(err);
  }
}
