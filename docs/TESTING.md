# Testing Guide

NearBite uses **Vitest**, **Supertest**, and **mongodb-memory-server** (with automatic fallback to a local MongoDB test database if the memory binary cannot download).

## Automated Tests

```powershell
cd C:\Projects\NearBite-JS
npm test
```

Test suites live in `apps/api/tests/`:
- `openingStatus.test.js` — Unit tests for the server-side Opening Status Engine (open, closing soon, opening soon, overnight hours, special holiday overrides, temporary closure) and pure-JS image signature/dimension validation (rejecting spoofed executables, parsing PNG dimensions).
- `api.integration.test.js` — Full end-to-end API integration tests covering:
  - Health endpoint & DB connectivity
  - Customer/Owner registration (confirming `ADMIN` cannot be self-assigned)
  - Login & invalid credential rejection
  - Business creation (never auto-`OWNER_VERIFIED`)
  - Resource-level ownership authorization (Owner 2 blocked from editing Owner 1's listing)
  - Real MongoDB `2dsphere` `$geoNear` nearby search (`[lng, lat]` order & distance calculation)
  - Menu items & immutable `PriceHistory` creation
  - Favorites persistence & duplicate prevention
  - Reviews creation, duplicate prevention, owner delete block, owner reply
  - Private report & dispute workflow (unauthorized 3rd party blocked)
  - Admin RBAC enforcement, dispute resolution, and `AuditLog` generation

## Linting & Production Build

```powershell
cd C:\Projects\NearBite-JS
npm run lint
npm run build
```

## Manual QA Checklist

1. Browse `/` and confirm real listings render in Nearby, Open Now, Featured, and Popular sections.
2. Deny GPS in the browser and verify manual city/area selection works smoothly.
3. Switch between List and Map views on `/explore` and verify marker popups link to `/business/[slug]`.
4. Confirm `/business/[slug]` displays the price disclaimer, opening hours, price history toggle, and review form.
5. Sign in as Owner, edit a menu item price, and confirm the previous price appears in Price History.
6. Upload a `.png` / `.jpg` photo in Owner Dashboard and try uploading a renamed text file (must be rejected).
7. Sign in as Customer and verify `/admin` denies access.
