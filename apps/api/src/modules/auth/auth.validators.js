import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  email: z.string().trim().email('Please enter a valid email address.').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128)
    .regex(/[A-Za-z]/, 'Password must include at least one letter.')
    .regex(/\d/, 'Password must include at least one number.'),
  phone: z.string().trim().max(20).optional().default(''),
  // Intentionally forbid ADMIN role via public registration
  accountType: z.enum(['CUSTOMER', 'OWNER']).optional().default('CUSTOMER'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required.').toLowerCase(),
  password: z.string().min(1, 'Password is required.'),
});

export const verifyEmailSchema = z.object({
  token: z.string().trim().min(16, 'Invalid verification token.'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid email is required.').toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(16, 'Invalid reset token.'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128)
    .regex(/[A-Za-z]/, 'Password must include at least one letter.')
    .regex(/\d/, 'Password must include at least one number.'),
});

export const mfaVerifyLoginSchema = z.object({
  mfaToken: z.string().min(10),
  code: z.string().trim().regex(/^\d{6}$/, 'Enter a 6-digit authenticator code.'),
});

export const mfaCodeSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, 'Enter a 6-digit authenticator code.'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(20).optional(),
});
