# Architecture — NearBite

NearBite follows a **modular monolithic** architecture designed to be easy to understand, secure, and scalable without microservices overhead.

## High-Level Flow

```
Browser (Next.js App Router, React 19, Tailwind v4, Leaflet)
   │  HTTPS REST JSON (Cookies + CSRF Header or Bearer JWT)
   ▼
Express.js API (apps/api/src/app.js)
   ├── Helmet, Strict CORS Allowlist, Rate Limiters, express-mongo-sanitize
   ├── Route Modules (/api/v1/*)
   │     ├── Validators (Zod)
   │     ├── Auth & Resource-Level Authorization Middleware
   │     ├── Controllers & Services
   │     └── Opening Status Engine / Image Signature Validator
   ├── Provider Adapters (Storage, Email, Geocoding, Audit)
   ▼
MongoDB + Mongoose 8 (22 collections, 2dsphere index)
```

## Module Organization

Each domain lives in `apps/api/src/modules/<domain>/`:
- `auth` — register, login, TOTP MFA, refresh rotation, logout, email verification, password reset
- `businesses` — search, `$geoNear`, slug detail, CRUD, hours, special hours, closures
- `categories` — public catalog, food types, moderated suggestions, public map config, geocoding
- `menus` — menu sections, menu items, immutable `PriceHistory`
- `favorites` — saved places with unique `(user, business)` index
- `reviews` — reviews, duplicate prevention, owner replies (no owner deletion), rating recompute
- `reports` — community & review reporting, auto-creation of private `Dispute`
- `disputes` — private access-controlled workflow + private evidence upload/streaming
- `owner` — dashboard summary, full business management bundle, claims, verification requests
- `uploads` — business photo upload with magic-byte + dimension validation
- `notifications` — user inbox & read state
- `admin` — strict `ADMIN`-only moderation console, duplicate detection, audit logs

## Transaction Strategy

`apps/api/src/config/database.js` exports `runWithOptionalTransaction(fn)`. On replica sets / MongoDB Atlas, it executes writes inside a Mongoose transaction session. On standalone local MongoDB instances, it gracefully runs sequentially without throwing replica-set errors.

## Future Expansion (Without Rewrites)

- Business `planTier` defaults to `'FREE'` in V1 so paid tiers can be added later cleanly.
- External services (storage, email, geocoding, map tiles) sit behind adapter files in `apps/api/src/services/`.
