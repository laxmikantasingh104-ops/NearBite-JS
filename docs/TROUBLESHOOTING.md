# Troubleshooting

## 1. API fails to connect to MongoDB
- Verify MongoDB is running locally (`127.0.0.1:27017`) or that your Atlas `MONGODB_URI` is valid.
- Check Atlas **Network Access** allowlist if you see `ServerSelectionError`.

## 2. CORS error in browser console
- Ensure `FRONTEND_URL` in `apps/api/.env` matches the exact origin of the Next.js app (including `http://` vs `https://` and no trailing slash).
- Restart the Express API after editing `.env`.

## 3. Nearby search returns 0 results
- Check that your `2dsphere` index exists (`db.businesses.getIndexes()`).
- Verify coordinates were entered as `[longitude, latitude]` (e.g. Bhubaneswar is `[85.84, 20.29]`, **not** `[20.29, 85.84]`).
- Increase `radiusKm` or pick **Saheed Nagar, Bhubaneswar** from the location modal when testing seeded data.

## 4. Cookies / CSRF error on login or mutations
- In cross-origin production (Vercel + Render), set `COOKIE_SAME_SITE=none` and `COOKIE_SECURE=true` on Render.
- On localhost HTTP, keep `COOKIE_SAME_SITE=lax` and `COOKIE_SECURE=false`.

## 5. Image upload rejected
- Only real JPEG, PNG, or WebP images ≤ 5 MB and between `100×100` and `6000×6000` pixels are accepted. Renaming a PDF or EXE to `.jpg` is intentionally blocked by magic-byte inspection.

## 6. Map tiles look blank
- Check your network connection and verify `NEXT_PUBLIC_MAP_TILE_URL` or `MAP_TILE_URL` is valid and has a working API key if using MapTiler/Stadia.
