import { slugifyText } from '@nearbite/shared';
import {
  Business,
  BusinessHour,
  SpecialHour,
  MenuItem,
} from '../../models/index.js';
import { calculateOpeningStatus } from '../../utils/openingStatus.js';
import { calculateDistanceMeters } from '../../utils/sanitize.js';

export async function generateUniqueBusinessSlug(name) {
  const base = slugifyText(name) || 'local-food-spot';
  let slug = base;
  let counter = 2;
  while (await Business.exists({ slug })) {
    slug = `${base}-${counter}`;
    counter += 1;
  }
  return slug;
}

/**
 * Enriches business documents with server-computed openingStatus and distanceMeters.
 * Never trusts client-provided distance or opening state.
 */
export async function enrichBusinesses(businesses, { originCoords = null } = {}) {
  if (!businesses || businesses.length === 0) return [];

  const ids = businesses.map((b) => b._id);
  const [allHours, allSpecials] = await Promise.all([
    BusinessHour.find({ business: { $in: ids } }).lean(),
    SpecialHour.find({ business: { $in: ids } }).lean(),
  ]);

  const hoursMap = new Map();
  for (const h of allHours) {
    const key = String(h.business);
    if (!hoursMap.has(key)) hoursMap.set(key, []);
    hoursMap.get(key).push(h);
  }

  const specialsMap = new Map();
  for (const s of allSpecials) {
    const key = String(s.business);
    if (!specialsMap.has(key)) specialsMap.set(key, []);
    specialsMap.get(key).push(s);
  }

  const now = new Date();

  return businesses.map((doc) => {
    const b = typeof doc.toObject === 'function' ? doc.toObject() : doc;
    const key = String(b._id);
    const openingStatus = calculateOpeningStatus({
      business: b,
      weeklyHours: hoursMap.get(key) || [],
      specialHours: specialsMap.get(key) || [],
      now,
    });

    // Prefer exact MongoDB $geoNear distance if attached; otherwise compute server-side Haversine
    let distanceMeters =
      typeof b.distanceMeters === 'number' ? Math.round(b.distanceMeters) : null;
    if (distanceMeters === null && originCoords && b.location?.coordinates) {
      distanceMeters = calculateDistanceMeters(originCoords, b.location.coordinates);
    }

    return {
      ...b,
      id: String(b._id),
      openingStatus,
      distanceMeters,
    };
  });
}

export async function recomputeBusinessRating(businessId) {
  const { Review } = await import('../../models/index.js');
  const { MODERATION_STATUS } = await import('@nearbite/shared');
  const stats = await Review.aggregate([
    {
      $match: {
        business: businessId,
        moderationStatus: MODERATION_STATUS.PUBLISHED,
      },
    },
    {
      $group: {
        _id: '$business',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  const averageRating = stats[0] ? Math.round(stats[0].avgRating * 10) / 10 : 0;
  const reviewCount = stats[0] ? stats[0].count : 0;

  await Business.updateOne(
    { _id: businessId },
    { $set: { averageRating, reviewCount } }
  );
  return { averageRating, reviewCount };
}

export async function findBusinessIdsMatchingFoodName(regex) {
  const items = await MenuItem.find({ name: regex, isAvailable: true })
    .select('business')
    .limit(100)
    .lean();
  return [...new Set(items.map((i) => String(i.business)))];
}
