# Database Design — MongoDB & Mongoose

NearBite defines **22 Mongoose models** in `apps/api/src/models/`:

| Collection | Purpose | Key Indexes |
| --- | --- | --- |
| `users` | Accounts (CUSTOMER, OWNER, ADMIN), MFA fields, lockout fields | `email` (unique), `role` |
| `sessions` | Server-side refresh token hashes & CSRF hashes for revocation | `refreshTokenHash` (unique), TTL `expiresAt` |
| `categories` | Controlled platform categories (8 defaults) | `name` (unique), `slug` (unique), `isActive` |
| `foodtypes` | Flexible dish tags (Gupchup, Chaat, etc.) | `name` (unique), `slug` (unique) |
| `businesses` | Core business listings & GeoJSON `Point` | `slug` (unique), **`location: '2dsphere'`**, compound `(status, category, averageRating)`, `(status, city, area)`, text index |
| `businesshours` | Weekly operating windows (supports multiple periods & overnight) | `(business, dayOfWeek)` (unique) |
| `specialhours` | Holiday/event overrides for specific dates (`YYYY-MM-DD`) | `(business, date)` (unique) |
| `menus` | Menu sections per business | `(business, sortOrder)` |
| `menuitems` | Individual items with listed prices & `priceLastUpdatedAt` | `(business, menu, isAvailable)`, text index |
| `pricehistories` | Immutable audit log of price changes | `(menuItem, changedAt)`, `(business, changedAt)` |
| `businessphotos` | Validated business photo metadata & storage keys | `(business, isApproved, createdAt)` |
| `businessclaims` | Ownership claims on community listings | `(business, claimant, status)` |
| `businessverifications` | Verification request history & reviewer decisions | `(business, createdAt)` |
| `reviews` | Customer ratings, comments, owner replies, moderation | `(business, author)` (unique), `(business, moderationStatus, createdAt)` |
| `favorites` | Saved businesses per user | `(user, business)` (unique) |
| `reports` | User reports on businesses/reviews | `(status, createdAt)` |
| `disputes` | Private dispute thread linked 1:1 with a business report | `report` (unique), `(business, status, createdAt)` |
| `disputeevidences` | Private evidence file metadata (non-public storage) | `dispute` |
| `categorysuggestions` | Owner-submitted food-type suggestions | `(slug, status)` |
| `businesschangehistories` | Change log for business edits, hours, status, verification | `(business, createdAt)` |
| `notifications` | User inbox alerts | `(user, isRead, createdAt)` |
| `auditlogs` | Immutable log of sensitive user/admin actions | `createdAt`, `(targetType, targetId)` |

## Geospatial Format

All coordinates strictly follow **GeoJSON `[longitude, latitude]` order**:

```js
location: {
  type: 'Point',
  coordinates: [85.8451, 20.2912] // [longitude, latitude]
}
```

When passing coordinates to Leaflet (which expects `[latitude, longitude]`), `LeafletMap.jsx` explicitly converts `[coords[1], coords[0]]`.
