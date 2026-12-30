# NEARBITE

**Find food. Find nearby.**

NearBite is a complete, full-stack local food discovery platform built with **JavaScript (ES6+)**, **Next.js (App Router)**, **React**, **Tailwind CSS**, **Node.js**, **Express.js**, **MongoDB**, and **Mongoose**.

It helps people discover nearby restaurants, cafés, hotels, bakeries, sweet shops, juice shops, gupchup corners, chaat stalls, bada paw stalls, momos carts, and local eateries — with real opening statuses, stored coordinates, listed prices, reviews, and directions.

> **Important scope note:** NearBite V1 is **strictly a discovery platform** — it does NOT include food delivery, online ordering, online payments, delivery riders, subscriptions, or paid listings. V1 is free for both customers and business owners.

---

## 1. Main Features

- **Customer Discovery:** Homepage (`What's good around you?`), real API-backed search, category & food-type filters, open-now filter, distance filter, rating/price sorting, pagination, and responsive desktop + mobile bottom navigation.
- **Location & Interactive Map:** Browser GPS (optional, with graceful denied/unavailable/timeout fallbacks), manual city/area presets, MongoDB `2dsphere` geospatial queries (`[longitude, latitude]` order), and Leaflet map with configurable tile provider.
- **Business Detail Pages (`/business/[slug]`):** Photos, address, server-calculated distance, directions link, call button, opening hours + special holiday hours, live server-computed open status, menu with listed prices, **price change disclaimer**, immutable `PriceHistory`, customer reviews, favorites, reporting, and business claim modal.
- **Trust & Verification:** Transparent states (`COMMUNITY_ADDED`, `INFORMATION_VERIFIED`, `OWNER_VERIFIED`, `UNDER_REVIEW`). New listings never automatically become `OWNER_VERIFIED`, and email verification does not count as ownership verification.
- **Owner Dashboard (`/owner`):** Add businesses, manage weekly/special hours, temporary/permanent closures, menus & prices (preserving `PriceHistory`), upload validated photos (magic-byte + dimension checks), respond to reviews (cannot delete negative reviews), respond to private disputes, request verification with flexible evidence suitable for small street vendors, and suggest food types.
- **Reports & Private Disputes:** Users can report wrong prices, wrong hours, fake/duplicate listings, etc. Opens a private dispute workflow visible only to the reporter, business owner, and admins. Private evidence files are never served statically.
- **Admin Dashboard (`/admin`):** Strict role-based console (admin roles cannot be self-assigned via registration), MFA support (TOTP via Google Authenticator / Authy), business verification/suspension, claim review, duplicate detector, dispute resolution, review moderation, user management, category CRUD, food-type suggestion approval, and `AuditLog`.

---

## 2. Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | HTML5, CSS3, JavaScript (ES6+), React 19, Next.js 15 (App Router), Tailwind CSS 4, Leaflet, Lucide Icons |
| Backend | Node.js (≥20), Express.js 4, JavaScript (ESM), Zod, bcryptjs, JWT, Helmet, CORS, Rate Limiting, Multer 2, OTPAuth, QRCode, Nodemailer |
| Database | MongoDB + Mongoose 8 (22 collections with `2dsphere`, compound, unique, and text indexes) |
| Testing & Lint | Vitest, Supertest, mongodb-memory-server, ESLint 9 |
| Deployment | Vercel (frontend), Render (backend via `render.yaml`), MongoDB Atlas (database), configurable Cloudinary/S3 storage & MapTiler/Carto tiles |

---

## 3. Architecture Overview

NearBite uses a clean **modular monolithic** architecture inside an npm workspaces monorepo:

```
NearBite-JS/
├── apps/
│   ├── web/            # Next.js App Router frontend
│   │   ├── app/        # Pages: /, /explore, /categories, /map, /business/[slug], /favorites, /profile, /owner, /admin, /auth/*
│   │   ├── components/ # Navbar, Footer, BusinessCard, LocationModal, LeafletMap, StatusBadges
│   │   ├── hooks/      # useAuth, useLocation
│   │   ├── lib/        # API fetch client with cookie + CSRF + refresh handling
│   │   └── styles/     # Tailwind v4 global theme
│   └── api/            # Express.js REST API
│       ├── src/
│       │   ├── config/     # env.js, database.js
│       │   ├── middleware/ # auth.js, rateLimiters.js, upload.js, validate.js, errorHandler.js
│       │   ├── models/     # 22 Mongoose models
│       │   ├── modules/    # auth, businesses, categories, menus, favorites, reviews, reports, disputes, owner, admin, uploads, notifications
│       │   ├── routes/     # Centralized /api/v1 router
│       │   ├── services/   # Provider-independent adapters (storage, email, geocoding, audit)
│       │   └── utils/      # openingStatus engine, imageValidator, tokens, sanitize, ApiError
│       └── tests/          # Unit + API integration tests
├── packages/
│   └── shared/         # Shared constants, enums, preset locations, formatDistance, slugifyText
├── scripts/
│   ├── seed.js         # Idempotent demo data seeder
│   └── create-admin.js # Secure CLI script to create/promote an admin account
├── docs/               # Detailed technical documentation (11 files)
├── render.yaml         # Render deployment blueprint
└── package.json        # Workspace scripts
```

Frontend communicates with the Express backend over REST JSON at `NEXT_PUBLIC_API_URL` (default `http://localhost:5000/api/v1`).

---

## 4. Provider-Independent Adapters

All external infrastructure is configured through environment variables so you can start free and upgrade later without rewriting business logic:

- **Database:** `MONGODB_URI` (local MongoDB or MongoDB Atlas)
- **Storage:** `STORAGE_PROVIDER` (`local` | `cloudinary` | `s3` interface)
- **Email:** `EMAIL_PROVIDER` (`console` | `smtp` | `resend`)
- **Map Tiles:** `MAP_PROVIDER`, `MAP_TILE_URL`, `MAP_TILE_ATTRIBUTION`
- **Geocoding:** `GEOCODING_PROVIDER` (`manual` | `nominatim` | `opencage`)

---

## 5. How Geospatial Search Works

1. Every business stores its location in GeoJSON format using MongoDB's **strict `[longitude, latitude]` order** inside `business.location.coordinates`.
2. A `2dsphere` index is defined on `Business.location`.
3. When a user searches with `lat`, `lng`, and `radiusKm`, the backend runs a MongoDB `$geoNear` aggregation pipeline (`spherical: true`), returning real server-calculated `distanceMeters`. Client-supplied distance values are never accepted.

---

## 6. How to Run Locally (Windows PowerShell)

### Prerequisites
- Node.js 20+ (verified on v24.10.0)
- MongoDB running locally on `mongodb://127.0.0.1:27017/nearbite` **or** a MongoDB Atlas URI

### Steps

```powershell
# 1. Open the project folder
cd C:\Projects\NearBite-JS

# 2. Install dependencies
npm install

# 3. Copy environment templates
Copy-Item apps\api\.env.example apps\api\.env
Copy-Item apps\web\.env.example apps\web\.env.local

# 4. Seed sample categories, food types, demo users, and 8 sample local food businesses
npm run seed

# 5. Terminal 1 — Start Express API (http://localhost:5000/api/v1/health)
npm run dev:api

# 6. Terminal 2 — Start Next.js frontend (http://localhost:3000)
npm run dev:web
```

### Demo Accounts (created by `npm run seed` for local testing)
- **Customer:** `customer@nearbite.example` / `DemoUser@123`
- **Owner:** `owner@nearbite.example` / `DemoOwner@123`
- **Admin:** Set `ADMIN_SEED_EMAIL` and `ADMIN_SEED_PASSWORD` before running `npm run create-admin`.

---

## 7. Testing, Linting & Production Build

```powershell
cd C:\Projects\NearBite-JS

# Run ESLint across API and Web
npm run lint

# Run Vitest unit + API integration tests
npm test

# Build Next.js frontend for production
npm run build
```

---

## 8. Documentation Index

- [ARCHITECTURE.md](./docs/ARCHITECTURE.md) — Modular monolith design & request flow
- [DATABASE.md](./docs/DATABASE.md) — All 22 collections, relationships, and indexes
- [API.md](./docs/API.md) — Complete REST endpoint reference
- [SECURITY.md](./docs/SECURITY.md) — Security controls & remaining limitations
- [AUTHENTICATION.md](./docs/AUTHENTICATION.md) — Auth, cookies, CSRF, refresh rotation & MFA
- [DEPLOYMENT.md](./docs/DEPLOYMENT.md) — Step-by-step Render + Vercel + Atlas deployment
- [ENVIRONMENT.md](./docs/ENVIRONMENT.md) — Every environment variable explained
- [TESTING.md](./docs/TESTING.md) — Automated & manual QA guide
- [BACKUP_AND_RECOVERY.md](./docs/BACKUP_AND_RECOVERY.md) — Atlas & local MongoDB backups
- [CONTRIBUTING.md](./docs/CONTRIBUTING.md) — Contribution guidelines
- [TROUBLESHOOTING.md](./docs/TROUBLESHOOTING.md) — Common errors & fixes

---

## 9. Known Limitations (V1)

- Free-tier hosting (Render Free) spins down after inactivity, causing a cold start (~30–60s) on the first request.
- S3 storage adapter interface is scaffolded; Cloudinary and local disk adapters are fully implemented.
- Public OpenStreetMap tile servers are for development only — configure a production provider (e.g. MapTiler, Carto, Stadia) before launching to heavy traffic.
- No automated cloud CI/CD pipeline or malware antivirus scanner is included in V1.

---

## License

MIT — See [LICENSE](./LICENSE).
