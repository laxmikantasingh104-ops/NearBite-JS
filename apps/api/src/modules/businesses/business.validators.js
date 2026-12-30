import { z } from 'zod';
import {
  DEFAULT_TIMEZONE,
  PRICE_RANGE_VALUES,
} from '@nearbite/shared';

export const createBusinessSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1500).optional().default(''),
  category: z.string().regex(/^[a-fA-F0-9]{24}$/, 'Select a valid category.'),
  foodTypes: z.array(z.string().regex(/^[a-fA-F0-9]{24}$/)).max(15).optional().default([]),
  address: z.object({
    street: z.string().trim().min(2).max(200),
    landmark: z.string().trim().max(160).optional().default(''),
    area: z.string().trim().min(2).max(100),
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().min(2).max(100),
    postalCode: z.string().trim().max(16).optional().default(''),
  }),
  // Explicit lat/lng input converted to GeoJSON [lng, lat] on the server
  longitude: z.coerce.number().min(-180).max(180),
  latitude: z.coerce.number().min(-90).max(90),
  timezone: z.string().trim().max(60).optional().default(DEFAULT_TIMEZONE),
  contact: z
    .object({
      phone: z.string().trim().max(20).optional().default(''),
      altPhone: z.string().trim().max(20).optional().default(''),
      email: z.string().trim().email().or(z.literal('')).optional().default(''),
      website: z.string().trim().max(200).optional().default(''),
    })
    .optional()
    .default({}),
  priceRange: z.enum(PRICE_RANGE_VALUES).optional().default('BUDGET'),
  averageCostForTwo: z.coerce.number().min(0).max(50000).nullable().optional().default(null),
  coverPhotoUrl: z.string().trim().url().or(z.literal('')).optional().default(''),
});

export const updateBusinessSchema = createBusinessSchema.partial();

export const weeklyHoursSchema = z.object({
  hours: z
    .array(
      z.object({
        dayOfWeek: z.coerce.number().int().min(0).max(6),
        isClosed: z.boolean(),
        periods: z
          .array(
            z.object({
              openTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
              closeTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
            })
          )
          .max(4)
          .optional()
          .default([]),
      })
    )
    .min(1)
    .max(7),
});

export const specialHourSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format.'),
  isClosed: z.boolean(),
  reason: z.string().trim().max(160).optional().default('Special holiday hours'),
  periods: z
    .array(
      z.object({
        openTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
        closeTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
      })
    )
    .max(4)
    .optional()
    .default([]),
});

export const closureSchema = z.object({
  status: z.enum(['ACTIVE', 'TEMPORARILY_CLOSED', 'PERMANENTLY_CLOSED']),
  reason: z.string().trim().max(300).optional().default(''),
  reopenDate: z.string().datetime().nullable().optional().default(null),
});
