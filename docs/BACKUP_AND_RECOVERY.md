# Backup & Recovery Guide

## MongoDB Atlas (Production)

1. **M0 Free Tier:** Automated continuous cloud backups are not included on M0. Export periodic snapshots using `mongodump`:
   ```powershell
   mongodump --uri="mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/nearbite" --out="C:\Backups\nearbite-$(Get-Date -Format yyyyMMdd)"
   ```
2. **M2 / M10+ Paid Tiers:** Enable Atlas Cloud Backups with daily snapshots and point-in-time recovery.
3. **Restore:**
   ```powershell
   mongorestore --uri="mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/nearbite" --drop "C:\Backups\nearbite-YYYYMMDD\nearbite"
   ```

## Local Development MongoDB

```powershell
mongodump --uri="mongodb://127.0.0.1:27017/nearbite" --out="C:\Backups\nearbite-local"
mongorestore --uri="mongodb://127.0.0.1:27017/nearbite" "C:\Backups\nearbite-local\nearbite"
```

## Media Storage Backups

- **Cloudinary:** Enable auto-backup in Cloudinary settings for critical business photos.
- **Immutable History:** Never delete `pricehistories`, `auditlogs`, or `businesschangehistories` records when cleaning test data.
