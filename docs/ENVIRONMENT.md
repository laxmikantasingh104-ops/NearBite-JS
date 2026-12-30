# Environment Variables Reference

Never commit `.env` or `.env.local` files. Only `.env.example` templates belong in Git.

## Backend (`apps/api/.env`)

| Variable | Description | Default (Dev) |
| --- | --- | --- |
| `NODE_ENV` | `development`, `test`, or `production` | `development` |
| `PORT` | Express listen port | `5000` |
| `API_PREFIX` | REST API base prefix | `/api/v1` |
| `TRUST_PROXY` | Set `1` behind Render/Vercel/Nginx | `0` |
| `MONGODB_URI` | MongoDB local or Atlas connection string | `mongodb://127.0.0.1:27017/nearbite` |
| `FRONTEND_URL` | Allowed CORS origin(s), comma-separated | `http://localhost:3000` |
| `COOKIE_SAME_SITE` | `lax` locally, `none` for cross-origin HTTPS | `lax` |
| `COOKIE_SECURE` | `false` on HTTP localhost, `true` in prod HTTPS | `false` |
| `JWT_ACCESS_SECRET` | Strong random secret (≥32 chars, required in prod) | dev placeholder |
| `JWT_REFRESH_SECRET` | Distinct strong random secret (≥32 chars) | dev placeholder |
| `JWT_ACCESS_EXPIRES_IN` | Access token lifetime | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token lifetime | `7d` |
| `BCRYPT_ROUNDS` | bcrypt cost factor | `10` (dev) / `12` (prod) |
| `EMAIL_PROVIDER` | `console` \| `smtp` \| `resend` | `console` |
| `EMAIL_FROM` | Sender address | `NearBite <no-reply@nearbite.local>` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | Used when `EMAIL_PROVIDER=smtp` | empty |
| `RESEND_API_KEY` | Used when `EMAIL_PROVIDER=resend` | empty |
| `STORAGE_PROVIDER` | `local` \| `cloudinary` \| `s3` | `local` |
| `LOCAL_UPLOAD_DIR` | Public local uploads dir | `uploads` |
| `LOCAL_PRIVATE_UPLOAD_DIR` | Private dispute evidence dir (never static!) | `private-uploads` |
| `PUBLIC_API_BASE_URL` | Base URL for local upload links | `http://localhost:5000` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Used when `STORAGE_PROVIDER=cloudinary` | empty |
| `GEOCODING_PROVIDER` | `manual` \| `nominatim` \| `opencage` | `manual` |
| `MAP_PROVIDER`, `MAP_TILE_URL`, `MAP_TILE_ATTRIBUTION` | Exposed safely via `/config/public` | `osm-dev` |

## Frontend (`apps/web/.env.local`)

| Variable | Description | Default |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Backend REST API base URL (including `/api/v1`) | `http://localhost:5000/api/v1` |
| `API_PROXY_TARGET` | Optional backend origin for Next.js `/api/v1` rewrite proxy | unset |
| `NEXT_PUBLIC_MAP_PROVIDER` | Tile provider label | `osm-dev` |
| `NEXT_PUBLIC_MAP_TILE_URL` | Leaflet tile URL template | OSM dev URL |
| `NEXT_PUBLIC_MAP_TILE_ATTRIBUTION` | Required tile attribution HTML | `&copy; OpenStreetMap contributors` |
| `NEXT_PUBLIC_SITE_URL` | Public web origin | `http://localhost:3000` |
