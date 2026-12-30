# REST API Reference

Base prefix: `/api/v1` (configurable via `API_PREFIX`).

All responses follow a consistent JSON envelope:

```json
{ "success": true, "data": { ... } }
{ "success": false, "error": { "code": "...", "message": "...", "details": [...] } }
```

## Public & Discovery
- `GET /health` — Service & DB health check
- `GET /config/public` — Safe map tile provider config & preset locations
- `GET /locations/geocode?q=` — Geocode search via configured adapter
- `GET /categories` — Active categories with live business counts
- `GET /food-types` — Active food types
- `GET /businesses` — Search, filter (`q`, `category`, `foodType`, `city`, `area`, `openNow`, `minRating`, `priceRange`, `verifiedOnly`, `featured`, `sort`, `page`, `limit`), and real `2dsphere` nearby search (`lat`, `lng`, `radiusKm`)
- `GET /businesses/slug/:slug` — Full detail bundle (hours, special hours, menus, photos, reviews, live `openingStatus`, optional `distanceMeters`)
- `GET /businesses/:businessId/price-history` — Public immutable price history
- `GET /reviews/business/:businessId` — Published reviews for a business

## Authentication (`/auth`)
- `POST /auth/register` — Register `CUSTOMER` or `OWNER` (never `ADMIN`)
- `POST /auth/login` — Sign in (returns `mfaRequired: true` if TOTP enabled)
- `POST /auth/mfa/verify-login` — Complete TOTP MFA challenge
- `POST /auth/refresh` — Rotate refresh session cookie
- `POST /auth/logout` — Revoke session & clear cookies
- `POST /auth/verify-email` — Confirm email verification token
- `POST /auth/forgot-password` — Send reset email (generic non-enumerating response)
- `POST /auth/reset-password` — Reset password & revoke all active sessions
- `GET /auth/me` *(Auth)* — Current user profile
- `PATCH /auth/me` *(Auth)* — Update name/phone
- `POST /auth/mfa/setup` *(Auth)* — Generate TOTP secret & QR data URL
- `POST /auth/mfa/enable` *(Auth)* — Verify code & enable MFA

## Authenticated Customer & Owner
- `GET /favorites` / `POST /favorites/:businessId` / `DELETE /favorites/:businessId`
- `POST /reviews/business/:businessId`, `PATCH /reviews/:reviewId`, `DELETE /reviews/:reviewId` *(author/admin only)*, `POST /reviews/:reviewId/respond` *(owner)*
- `POST /reports`, `GET /reports/mine`
- `GET /disputes/:disputeId`, `POST /disputes/:disputeId/owner-response`, `POST /disputes/:disputeId/evidence` *(private multipart)*, `GET /disputes/:disputeId/evidence/:evidenceId` *(authorized stream)*, `GET /disputes/owner/inbox`
- `POST /food-types/suggestions`
- `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all`
- `POST /businesses` — Create listing (starts `COMMUNITY_ADDED`)
- `PATCH /businesses/:businessId` *(Manager)* — Update info/location
- `PUT /businesses/:businessId/hours` *(Manager)* — Save weekly hours
- `POST /businesses/:businessId/special-hours` *(Manager)*, `DELETE /businesses/:businessId/special-hours/:specialHourId`
- `PATCH /businesses/:businessId/closure` *(Manager)* — Set `ACTIVE` / `TEMPORARILY_CLOSED` / `PERMANENTLY_CLOSED`
- `POST /businesses/:businessId/menus`, `POST /businesses/:businessId/menu-items`, `PATCH /businesses/:businessId/menu-items/:itemId`, `DELETE /businesses/:businessId/menu-items/:itemId`
- `POST /businesses/:businessId/photos` *(Manager, multipart)*, `DELETE /businesses/:businessId/photos/:photoId`
- `GET /owner/dashboard`, `GET /owner/businesses/:businessId/manage`, `POST /owner/claims`, `POST /owner/businesses/:businessId/verification-requests`

## Admin (`/admin`, strict `ADMIN` role required)
- `GET /admin/overview`
- `GET /admin/businesses`, `PATCH /admin/businesses/:businessId`
- `GET /admin/duplicates`
- `GET /admin/claims`, `POST /admin/claims/:claimId/review`
- `GET /admin/verifications`, `POST /admin/verifications/:requestId/review`
- `GET /admin/disputes`, `POST /admin/disputes/:disputeId/resolve`
- `GET /admin/reviews`, `PATCH /admin/reviews/:reviewId/moderate`
- `GET /admin/users`, `PATCH /admin/users/:userId`
- `POST /admin/categories`
- `GET /admin/suggestions`, `POST /admin/suggestions/:suggestionId/review`
- `GET /admin/audit-logs`
