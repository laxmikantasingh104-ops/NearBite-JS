import mongoose from 'mongoose';
import {
  BUSINESS_STATUS,
  MODERATION_STATUS,
  ROLES,
  VERIFICATION_STATUS,
} from '@nearbite/shared';
import {
  Business,
  BusinessHour,
  BusinessPhoto,
  Category,
  Favorite,
  FoodType,
  Menu,
  MenuItem,
  Review,
  SpecialHour,
} from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { calculateOpeningStatus } from '../../utils/openingStatus.js';
import {
  calculateDistanceMeters,
  escapeRegex,
  isValidObjectIdString,
  parsePagination,
} from '../../utils/sanitize.js';
import { recordBusinessChange } from '../../services/auditService.js';
import {
  enrichBusinesses,
  findBusinessIdsMatchingFoodName,
  generateUniqueBusinessSlug,
} from './business.service.js';

export async function searchBusinesses(req, res) {
  const {
    q = '',
    category = '',
    foodType = '',
    city = '',
    area = '',
    lat,
    lng,
    radiusKm = '25',
    openNow = 'false',
    minRating = '0',
    priceRange = '',
    verifiedOnly = 'false',
    featured = 'false',
    sort = 'relevance',
  } = req.query;

  const { page, limit, skip } = parsePagination(req.query, 12, 50);

  const hasCoords =
    lat !== undefined &&
    lng !== undefined &&
    lat !== '' &&
    lng !== '' &&
    Number.isFinite(Number(lat)) &&
    Number.isFinite(Number(lng));
  const originCoords = hasCoords ? [Number(lng), Number(lat)] : null; // GeoJSON [lng, lat]

  if (hasCoords) {
    const [oLng, oLat] = originCoords;
    if (oLng < -180 || oLng > 180 || oLat < -90 || oLat > 90) {
      throw ApiError.badRequest('Invalid latitude or longitude coordinates.');
    }
  }

  const filter = {
    status: { $in: [BUSINESS_STATUS.ACTIVE, BUSINESS_STATUS.TEMPORARILY_CLOSED] },
  };

  if (category) {
    if (isValidObjectIdString(category)) {
      filter.category = new mongoose.Types.ObjectId(category);
    } else {
      const catDoc = await Category.findOne({ slug: String(category).toLowerCase() }).lean();
      if (!catDoc) {
        return res.json({
          success: true,
          data: { items: [], pagination: { page, limit, total: 0, totalPages: 0 } },
        });
      }
      filter.category = catDoc._id;
    }
  }

  if (foodType) {
    if (isValidObjectIdString(foodType)) {
      filter.foodTypes = new mongoose.Types.ObjectId(foodType);
    } else {
      const ftDoc = await FoodType.findOne({ slug: String(foodType).toLowerCase() }).lean();
      if (!ftDoc) {
        return res.json({
          success: true,
          data: { items: [], pagination: { page, limit, total: 0, totalPages: 0 } },
        });
      }
      filter.foodTypes = ftDoc._id;
    }
  }

  if (city) filter['address.city'] = new RegExp(escapeRegex(String(city).trim()), 'i');
  if (area) filter['address.area'] = new RegExp(escapeRegex(String(area).trim()), 'i');
  if (priceRange) filter.priceRange = String(priceRange).toUpperCase();
  if (verifiedOnly === 'true') {
    filter.verificationStatus = {
      $in: [VERIFICATION_STATUS.OWNER_VERIFIED, VERIFICATION_STATUS.INFORMATION_VERIFIED],
    };
  }
  if (featured === 'true') filter.isFeatured = true;

  const ratingFloor = Number(minRating);
  if (Number.isFinite(ratingFloor) && ratingFloor > 0) {
    filter.averageRating = { $gte: ratingFloor };
  }

  if (q && String(q).trim()) {
    const regex = new RegExp(escapeRegex(String(q).trim()), 'i');
    const [matchingCategories, matchingFoodTypes, menuBusinessIds] = await Promise.all([
      Category.find({ name: regex }).select('_id').lean(),
      FoodType.find({ name: regex }).select('_id').lean(),
      findBusinessIdsMatchingFoodName(regex),
    ]);

    const orClauses = [
      { name: regex },
      { description: regex },
      { 'address.area': regex },
      { 'address.city': regex },
      { 'address.street': regex },
    ];
    if (matchingCategories.length > 0) {
      orClauses.push({ category: { $in: matchingCategories.map((c) => c._id) } });
    }
    if (matchingFoodTypes.length > 0) {
      orClauses.push({ foodTypes: { $in: matchingFoodTypes.map((f) => f._id) } });
    }
    if (menuBusinessIds.length > 0) {
      orClauses.push({ _id: { $in: menuBusinessIds.map((id) => new mongoose.Types.ObjectId(id)) } });
    }
    filter.$or = orClauses;
  }

  const filterOpenNow = openNow === 'true';
  let rawItems = [];
  let total = 0;

  if (hasCoords) {
    const parsedRadiusKm = Math.min(200, Math.max(0.5, Number(radiusKm) || 25));
    const maxDistanceMeters = parsedRadiusKm * 1000;

    const geoStage = {
      $geoNear: {
        near: { type: 'Point', coordinates: originCoords },
        distanceField: 'distanceMeters',
        maxDistance: maxDistanceMeters,
        spherical: true,
        query: filter,
      },
    };

    const sortStage =
      sort === 'rating'
        ? { averageRating: -1, reviewCount: -1, distanceMeters: 1 }
        : sort === 'newest'
          ? { createdAt: -1 }
          : { distanceMeters: 1, averageRating: -1 };

    const pipeline = [
      geoStage,
      { $sort: sortStage },
      ...(filterOpenNow ? [] : [{ $skip: skip }, { $limit: limit }]),
      {
        $lookup: {
          from: 'categories',
          localField: 'category',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'foodtypes',
          localField: 'foodTypes',
          foreignField: '_id',
          as: 'foodTypes',
        },
      },
    ];

    const [docs, countRes] = await Promise.all([
      Business.aggregate(pipeline),
      Business.aggregate([geoStage, { $count: 'total' }]),
    ]);
    rawItems = docs;
    total = countRes[0]?.total || 0;
  } else {
    const sortObj =
      sort === 'rating'
        ? { averageRating: -1, reviewCount: -1 }
        : sort === 'newest'
          ? { createdAt: -1 }
          : sort === 'popular'
            ? { reviewCount: -1, favoriteCount: -1, averageRating: -1 }
            : { isFeatured: -1, averageRating: -1, createdAt: -1 };

    const query = Business.find(filter)
      .populate('category', 'name slug icon')
      .populate('foodTypes', 'name slug')
      .sort(sortObj);

    if (!filterOpenNow) {
      query.skip(skip).limit(limit);
    }

    const [docs, count] = await Promise.all([query.lean(), Business.countDocuments(filter)]);
    rawItems = docs;
    total = count;
  }

  let enriched = await enrichBusinesses(rawItems, { originCoords });

  if (filterOpenNow) {
    enriched = enriched.filter((b) => b.openingStatus?.isOpen);
    total = enriched.length;
    enriched = enriched.slice(skip, skip + limit);
  }

  // Mark favorites for signed-in user
  let favoriteSet = new Set();
  if (req.user && enriched.length > 0) {
    const favs = await Favorite.find({
      user: req.user._id,
      business: { $in: enriched.map((b) => b._id) },
    })
      .select('business')
      .lean();
    favoriteSet = new Set(favs.map((f) => String(f.business)));
  }

  const items = enriched.map((b) => ({
    ...b,
    isFavorited: favoriteSet.has(String(b._id)),
  }));

  res.json({
    success: true,
    data: {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      origin: originCoords ? { lng: originCoords[0], lat: originCoords[1] } : null,
    },
  });
}

export async function getBusinessBySlug(req, res) {
  const { slug } = req.params;
  const { lat, lng } = req.query;

  const business = await Business.findOne({ slug: String(slug).toLowerCase() })
    .populate('category', 'name slug icon description')
    .populate('foodTypes', 'name slug')
    .populate('owner', 'name')
    .lean();

  if (!business || business.status === BUSINESS_STATUS.SUSPENDED) {
    throw ApiError.notFound('Business not found.');
  }

  const [weeklyHours, specialHours, menus, menuItems, photos, reviews, isFavorited] =
    await Promise.all([
      BusinessHour.find({ business: business._id }).sort({ dayOfWeek: 1 }).lean(),
      SpecialHour.find({ business: business._id }).sort({ date: 1 }).lean(),
      Menu.find({ business: business._id, isActive: true }).sort({ sortOrder: 1, title: 1 }).lean(),
      MenuItem.find({ business: business._id })
        .populate('foodType', 'name slug')
        .sort({ isPopular: -1, name: 1 })
        .lean(),
      BusinessPhoto.find({ business: business._id, isApproved: true })
        .sort({ createdAt: -1 })
        .lean(),
      Review.find({
        business: business._id,
        moderationStatus: MODERATION_STATUS.PUBLISHED,
      })
        .populate('author', 'name')
        .sort({ createdAt: -1 })
        .limit(30)
        .lean(),
      req.user
        ? Favorite.exists({ user: req.user._id, business: business._id })
        : Promise.resolve(null),
    ]);

  const originCoords =
    lat !== undefined && lng !== undefined && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))
      ? [Number(lng), Number(lat)]
      : null;

  const openingStatus = calculateOpeningStatus({
    business,
    weeklyHours,
    specialHours,
  });

  const distanceMeters = originCoords
    ? calculateDistanceMeters(originCoords, business.location?.coordinates)
    : null;

  const groupedMenus = menus.map((menu) => ({
    ...menu,
    id: String(menu._id),
    items: menuItems
      .filter((item) => String(item.menu) === String(menu._id))
      .map((item) => ({ ...item, id: String(item._id) })),
  }));

  res.json({
    success: true,
    data: {
      business: {
        ...business,
        id: String(business._id),
        openingStatus,
        distanceMeters,
        isFavorited: Boolean(isFavorited),
      },
      weeklyHours,
      specialHours,
      menus: groupedMenus,
      photos,
      reviews,
    },
  });
}

export async function createBusiness(req, res) {
  const data = req.validatedBody;
  const category = await Category.findOne({ _id: data.category, isActive: true });
  if (!category) {
    throw ApiError.badRequest('Selected category does not exist or is inactive.');
  }

  const slug = await generateUniqueBusinessSlug(data.name);

  // NOTE: A newly created business is NEVER automatically OWNER_VERIFIED.
  const business = await Business.create({
    name: data.name,
    slug,
    description: data.description,
    category: data.category,
    foodTypes: data.foodTypes,
    address: data.address,
    location: {
      type: 'Point',
      coordinates: [data.longitude, data.latitude], // GeoJSON [lng, lat]
    },
    timezone: data.timezone,
    contact: data.contact,
    priceRange: data.priceRange,
    averageCostForTwo: data.averageCostForTwo,
    coverPhotoUrl: data.coverPhotoUrl,
    createdBy: req.user._id,
    // Assign owner only if user is an OWNER; still requires verification for OWNER_VERIFIED badge
    owner: req.user.role === ROLES.OWNER ? req.user._id : null,
    verificationStatus: VERIFICATION_STATUS.COMMUNITY_ADDED,
    status: BUSINESS_STATUS.ACTIVE,
  });

  // Create default empty menu section for owner convenience
  await Menu.create({
    business: business._id,
    title: 'Popular Items',
    description: 'Signature dishes and listed prices',
    sortOrder: 0,
  });

  await recordBusinessChange({
    businessId: business._id,
    changedBy: req.user._id,
    changeType: 'CREATED',
    summary: `Business listing "${business.name}" created as COMMUNITY_ADDED.`,
  });

  res.status(201).json({
    success: true,
    data: {
      business: { ...business.toObject(), id: String(business._id) },
      message:
        'Business listing submitted! Ownership verification requires review before the Owner Verified badge is awarded.',
    },
  });
}

export async function updateBusiness(req, res) {
  const business = req.business;
  const data = req.validatedBody;
  const previousSnapshot = {
    name: business.name,
    address: business.address,
    location: business.location,
    priceRange: business.priceRange,
  };

  if (data.name !== undefined) business.name = data.name;
  if (data.description !== undefined) business.description = data.description;
  if (data.category !== undefined) {
    const cat = await Category.findOne({ _id: data.category, isActive: true });
    if (!cat) throw ApiError.badRequest('Invalid category.');
    business.category = data.category;
  }
  if (data.foodTypes !== undefined) business.foodTypes = data.foodTypes;
  if (data.address !== undefined) business.address = { ...business.address.toObject(), ...data.address };
  if (data.longitude !== undefined && data.latitude !== undefined) {
    business.location = { type: 'Point', coordinates: [data.longitude, data.latitude] };
  }
  if (data.timezone !== undefined) business.timezone = data.timezone;
  if (data.contact !== undefined) business.contact = { ...business.contact.toObject(), ...data.contact };
  if (data.priceRange !== undefined) business.priceRange = data.priceRange;
  if (data.averageCostForTwo !== undefined) business.averageCostForTwo = data.averageCostForTwo;
  if (data.coverPhotoUrl !== undefined) business.coverPhotoUrl = data.coverPhotoUrl;

  await business.save();

  await recordBusinessChange({
    businessId: business._id,
    changedBy: req.user._id,
    changeType: data.longitude !== undefined ? 'LOCATION_UPDATED' : 'INFO_UPDATED',
    summary: 'Business details updated by authorized manager.',
    previousValue: previousSnapshot,
    newValue: {
      name: business.name,
      address: business.address,
      location: business.location,
      priceRange: business.priceRange,
    },
  });

  res.json({ success: true, data: { business: { ...business.toObject(), id: String(business._id) } } });
}

export async function updateWeeklyHours(req, res) {
  const business = req.business;
  const { hours } = req.validatedBody;

  for (const entry of hours) {
    await BusinessHour.findOneAndUpdate(
      { business: business._id, dayOfWeek: entry.dayOfWeek },
      {
        $set: {
          isClosed: entry.isClosed,
          periods: entry.isClosed ? [] : entry.periods,
        },
      },
      { upsert: true, new: true }
    );
  }

  await recordBusinessChange({
    businessId: business._id,
    changedBy: req.user._id,
    changeType: 'HOURS_UPDATED',
    summary: 'Weekly opening hours updated.',
  });

  const saved = await BusinessHour.find({ business: business._id }).sort({ dayOfWeek: 1 }).lean();
  res.json({ success: true, data: { weeklyHours: saved } });
}

export async function upsertSpecialHour(req, res) {
  const business = req.business;
  const entry = req.validatedBody;

  const special = await SpecialHour.findOneAndUpdate(
    { business: business._id, date: entry.date },
    {
      $set: {
        isClosed: entry.isClosed,
        reason: entry.reason,
        periods: entry.isClosed ? [] : entry.periods,
        updatedBy: req.user._id,
      },
    },
    { upsert: true, new: true }
  );

  await recordBusinessChange({
    businessId: business._id,
    changedBy: req.user._id,
    changeType: 'SPECIAL_HOUR_UPDATED',
    summary: `Special hours set for ${entry.date} (${entry.reason}).`,
  });

  res.status(201).json({ success: true, data: { specialHour: special } });
}

export async function deleteSpecialHour(req, res) {
  await SpecialHour.deleteOne({ _id: req.params.specialHourId, business: req.business._id });
  res.json({ success: true, data: { message: 'Special hour removed.' } });
}

export async function updateClosureStatus(req, res) {
  const business = req.business;
  const { status, reason, reopenDate } = req.validatedBody;
  const previousStatus = business.status;

  business.status = status;
  business.temporaryClosureReason = status === 'ACTIVE' ? '' : reason;
  business.temporaryClosureUntil = status === 'TEMPORARILY_CLOSED' && reopenDate ? new Date(reopenDate) : null;
  await business.save();

  await recordBusinessChange({
    businessId: business._id,
    changedBy: req.user._id,
    changeType: 'STATUS_CHANGED',
    summary: `Business status changed from ${previousStatus} to ${status}.`,
    previousValue: { status: previousStatus },
    newValue: { status, reason },
  });

  res.json({ success: true, data: { business: { ...business.toObject(), id: String(business._id) } } });
}
