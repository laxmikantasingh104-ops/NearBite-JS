# Deployment Guide — Production Hosting

NearBite is prepared for a clean free-to-start cloud deployment using:
- **Database:** MongoDB Atlas (M0 Free Tier, 512 MB storage)
- **Backend API:** Render Web Service (`render.yaml` included)
- **Frontend Web:** Vercel (Next.js App Router)
- **Image Storage:** Cloudinary Free Tier (25 credits/month)
- **Map Tiles:** MapTiler / Carto / Stadia Maps free production tier (do NOT rely on public OSM community tiles for production traffic)

---

## Step 1 — Set up MongoDB Atlas

1. Create a free account at https://www.mongodb.com/atlas and create an **M0** cluster.
2. Under **Database Access**, create a strong user with `readWrite` permissions on the `nearbite` database.
3. Under **Network Access**, allow connections from your Render egress IPs (or `0.0.0.0/0` temporarily during setup, tightening later if using static egress IPs).
4. Copy the connection string:
   ```
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/nearbite?retryWrites=true&w=majority
   ```
5. Locally, verify seeding & index creation against Atlas (optional):
   ```powershell
   cd C:\Projects\NearBite-JS
   $env:MONGODB_URI="mongodb+srv://..."
   npm run seed
   ```

---

## Step 2 — Set up Cloudinary (Image Storage)

1. Create a free account at https://cloudinary.com.
2. Copy `Cloud Name`, `API Key`, and `API Secret` from the dashboard.
3. Render's local disk resets on every deploy/restart, so always set `STORAGE_PROVIDER=cloudinary` in production.

---

## Step 3 — Deploy Backend API to Render

1. Push `C:\Projects\NearBite-JS` to a GitHub repository.
2. Sign in to https://render.com → **New → Blueprint** (it detects `render.yaml`) **OR** **New → Web Service**:
   - **Root Directory:** `.` (repo root, since it uses npm workspaces)
   - **Build Command:** `npm install`
   - **Start Command:** `npm --workspace @nearbite/api run start`
   - **Health Check Path:** `/api/v1/health`
3. Configure Environment Variables on Render:
   - `NODE_ENV=production`
   - `TRUST_PROXY=1`
   - `MONGODB_URI=<your Atlas URI>`
   - `FRONTEND_URL=https://<your-app>.vercel.app`
   - `COOKIE_SAME_SITE=none`
   - `COOKIE_SECURE=true`
   - `JWT_ACCESS_SECRET=<random 64-char hex>`
   - `JWT_REFRESH_SECRET=<different random 64-char hex>`
   - `STORAGE_PROVIDER=cloudinary`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `MAP_PROVIDER=maptiler` (or `carto`)
   - `MAP_TILE_URL=<your provider tile URL with API key>`
   - `MAP_TILE_ATTRIBUTION=<required attribution>`
   - `EMAIL_PROVIDER=resend` (or `smtp`) with `RESEND_API_KEY` or `SMTP_*`
4. Verify your deployed API health URL:
   `https://<your-api>.onrender.com/api/v1/health`

> **Free-tier limit note:** Render Free Web Services sleep after ~15 minutes of inactivity. The first request after sleep can take 30–60 seconds. Upgrade to a paid Starter plan when you need always-on response times.

---

## Step 4 — Deploy Frontend to Vercel

1. Sign in to https://vercel.com → **Add New Project** → import your GitHub repository.
2. Set **Root Directory** to `apps/web`.
3. Add Environment Variables:
   - `NEXT_PUBLIC_API_URL=https://<your-api>.onrender.com/api/v1`
   - `API_PROXY_TARGET=https://<your-api>.onrender.com` *(optional — enables same-origin `/api/v1/*` proxying so cookies are first-party!)*
   - `NEXT_PUBLIC_MAP_PROVIDER=maptiler`
   - `NEXT_PUBLIC_MAP_TILE_URL=<your provider tile URL>`
   - `NEXT_PUBLIC_MAP_TILE_ATTRIBUTION=<required attribution>`
   - `NEXT_PUBLIC_SITE_URL=https://<your-app>.vercel.app`
4. Deploy and copy your live Vercel URL back into Render's `FRONTEND_URL`.

---

## Step 5 — Post-Deployment Verification Checklist

- [ ] `GET /api/v1/health` returns `status: "ok"` and `database.status: "connected"`
- [ ] Homepage loads real MongoDB listings (no console/CORS errors)
- [ ] Search & filters return real backend results
- [ ] Nearby search calculates distances from stored coordinates
- [ ] Map loads tiles from your production provider
- [ ] Register & Sign In work (cookies & CSRF succeed)
- [ ] Business detail `/business/[slug]` displays menu, price disclaimer, hours, and reviews
- [ ] Favorites persist after refresh
- [ ] Owner dashboard uploads photo to Cloudinary
- [ ] Admin account created via `create-admin.js` and MFA enabled
- [ ] Tested on both desktop and mobile viewports

---

## Map Tile Provider Policies

Public OpenStreetMap tile servers (`tile.openstreetmap.org`) are **not** intended for unlimited production traffic. Before public launch, switch to a provider such as:
- **MapTiler** (free tier up to 100k map loads/month)
- **CARTO Basemaps** (free non-commercial/limited tiers; check license)
- **Stadia Maps** (generous free dev/hobby tier)

Always display the provider's required attribution string.
