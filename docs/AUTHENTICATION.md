# Authentication & Session Flow

NearBite supports both **HttpOnly cookies** (primary browser flow) and **Bearer access tokens** (convenient for automated API tests and non-cookie clients).

## Cookies Issued on Sign-In
- `nb_access` — HttpOnly, short-lived (15 min) signed JWT
- `nb_refresh` — HttpOnly, rotating (7 days) signed JWT stored as a SHA-256 hash in the `sessions` collection
- `nb_csrf` — Readable cookie mirrored in the `X-CSRF-Token` request header on mutating requests

## Cross-Origin Production (Vercel + Render)
For separate domains, set on Render:
```env
COOKIE_SAME_SITE=none
COOKIE_SECURE=true
FRONTEND_URL=https://your-app.vercel.app
```
Alternatively, set `API_PROXY_TARGET=https://your-api.onrender.com` on Vercel so `/api/v1/*` requests proxy same-origin through Next.js rewrites!

## TOTP Multi-Factor Authentication (MFA)
1. Signed-in user (strongly recommended for admins) opens `/profile` and clicks **Set up Authenticator App**.
2. `POST /api/v1/auth/mfa/setup` generates a secret and returns a QR code data URL.
3. User scans the QR code and confirms with a 6-digit code via `POST /api/v1/auth/mfa/enable`.
4. Subsequent logins return `{ mfaRequired: true, mfaToken }` until verified via `POST /api/v1/auth/mfa/verify-login`.

## Trust Separation
Email verification (`isEmailVerified`) confirms inbox ownership only. It **never** grants `OWNER_VERIFIED` status on any business listing.
