/**
 * Secure CLI script to create or promote an administrator account.
 * Admin roles are NEVER assignable through public registration or public APIs.
 *
 * Usage (Windows PowerShell):
 *   $env:ADMIN_SEED_EMAIL="you@domain.com"; $env:ADMIN_SEED_PASSWORD="StrongPassword!123"; npm run create-admin
 */
import bcrypt from 'bcryptjs';
import { ROLES } from '@nearbite/shared';
import { connectDatabase, disconnectDatabase } from '../apps/api/src/config/database.js';
import { env } from '../apps/api/src/config/env.js';
import { User } from '../apps/api/src/models/index.js';

async function main() {
  const email = (process.env.ADMIN_SEED_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_SEED_PASSWORD || '';
  const name = (process.env.ADMIN_SEED_NAME || 'NearBite Admin').trim();

  if (!email || !password || password.length < 10) {
    console.error(
      'Please provide ADMIN_SEED_EMAIL and a strong ADMIN_SEED_PASSWORD (at least 10 characters).'
    );
    process.exit(1);
  }

  await connectDatabase();
  const existing = await User.findOne({ email });
  if (existing) {
    existing.role = ROLES.ADMIN;
    existing.isActive = true;
    existing.isEmailVerified = true;
    existing.passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
    await existing.save();
    console.log(`[Admin] Updated existing account ${email} to ADMIN.`);
  } else {
    const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
    await User.create({
      name,
      email,
      passwordHash,
      role: ROLES.ADMIN,
      isActive: true,
      isEmailVerified: true,
    });
    console.log(`[Admin] Created new ADMIN account: ${email}`);
  }
  console.log('[Admin] IMPORTANT: Sign in and immediately enable TOTP MFA from /admin.');
  await disconnectDatabase();
}

main().catch(async (err) => {
  console.error('[Admin] Error:', err);
  await disconnectDatabase();
  process.exit(1);
});
