# Contributing to NearBite

Thank you for contributing to NearBite!

## Guidelines

1. **JavaScript only** — keep all code in readable ES6+ JavaScript (no TypeScript migration required).
2. **Respect the product scope** — NearBite V1 is local food discovery only (no delivery, ordering, or payments).
3. **Security first** — validate inputs with Zod, escape regex/HTML, never trust client-provided IDs for authorization, and never commit `.env` files.
4. **Geospatial order** — always store coordinates in MongoDB GeoJSON `[longitude, latitude]` order.
5. **Immutable history** — preserve `PriceHistory`, `AuditLog`, and `BusinessChangeHistory` records.

## Workflow

```powershell
npm install
npm run lint
npm test
npm run build
```

Make sure all checks pass and docs match any changed endpoints or models before opening a pull request.
