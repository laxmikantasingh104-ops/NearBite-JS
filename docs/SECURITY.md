# Security Implementation & Remaining Risks

NearBite applies defense-in-depth across backend, database, uploads, and frontend. No software system can be guaranteed 100% immune to all threats — see the remaining risks section below.

## Implemented Controls

1. **Password Security:** `bcryptjs` with strong cost (`BCRYPT_ROUNDS=12` in production). Account lockout after 5 consecutive failed logins (15 min cooldown).
2. **Authentication & Sessions:** Short-lived JWT access tokens (15m) + rotating refresh tokens (7d) hashed with SHA-256 inside MongoDB `Session` records. Logout and password reset revoke active sessions server-side.
3. **CSRF Protection:** Cookie-authenticated mutating requests (`POST`, `PUT`, `PATCH`, `DELETE`) verify a double-submit `X-CSRF-Token` header against the `nb_csrf` cookie using constant-time comparison (`crypto.timingSafeEqual`).
4. **RBAC & Resource Ownership:** `requireRole()` enforces strict role checks. `requireBusinessManager()` loads the business from MongoDB and verifies ownership/manager membership — never trusting client-supplied IDs.
5. **Admin Protection:** `ADMIN` cannot be self-assigned during public registration or via admin user-update endpoints; admins are provisioned only via `scripts/create-admin.js`. TOTP MFA is supported and strongly recommended for every admin account.
6. **API Hardening:** `helmet`, strict `CORS` origin allowlist, `express-rate-limit`, `express-mongo-sanitize` (prevents `$gt`/`$where`/dot-key NoSQL injection), Zod schema validation, 1 MB JSON body limit, regex escaping, and production error message masking.
7. **File Upload Security:** `multer` 2 memory buffer (5 MB max), MIME allowlist (`image/jpeg`, `image/png`, `image/webp`), binary magic-byte signature validation, pure-JS image dimension checks (100px–6000px), random hex filenames. Private dispute evidence is stored outside `/uploads` and streamed only after authorization checks.
8. **Frontend Security:** Security headers in `next.config.mjs` (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`), zero `dangerouslySetInnerHTML`, and explicit HTML escaping inside Leaflet marker popups.
9. **Audit Logging:** Sensitive admin and auth actions are recorded in `AuditLog` with actor, target, IP, and user agent.

## Remaining Limitations & Deployment Requirements

- Configure strong random `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` (≥32 chars each, distinct) in hosting dashboards.
- Enable **HTTPS everywhere** in production so `Secure` cookies work properly.
- Set `STORAGE_PROVIDER=cloudinary` (or implement S3) for persistent production media — Render's local disk is ephemeral.
- Malware scanning (e.g., ClamAV) is not bundled in V1.
- Consider adding Cloudflare WAF / DDoS protection in front of high-traffic deployments.
- Ensure MongoDB Atlas IP access list and strong database user credentials are configured.
