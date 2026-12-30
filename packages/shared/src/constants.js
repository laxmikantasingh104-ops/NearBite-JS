export const BRAND = {
  name: 'NEARBITE',
  displayName: 'NearBite',
  tagline: 'Find food. Find nearby.',
  heroTitle: "What's good around you?",
  priceDisclaimer:
    'Listed prices are provided for discovery and may change at any time. Please confirm current prices directly with the business before ordering.',
};

export const ROLES = {
  CUSTOMER: 'CUSTOMER',
  OWNER: 'OWNER',
  ADMIN: 'ADMIN',
};

export const ROLE_VALUES = Object.values(ROLES);

export const VERIFICATION_STATUS = {
  COMMUNITY_ADDED: 'COMMUNITY_ADDED',
  INFORMATION_VERIFIED: 'INFORMATION_VERIFIED',
  OWNER_VERIFIED: 'OWNER_VERIFIED',
  UNDER_REVIEW: 'UNDER_REVIEW',
};

export const VERIFICATION_STATUS_VALUES = Object.values(VERIFICATION_STATUS);

export const VERIFICATION_LABELS = {
  COMMUNITY_ADDED: 'Community Added',
  INFORMATION_VERIFIED: 'Info Verified',
  OWNER_VERIFIED: 'Owner Verified',
  UNDER_REVIEW: 'Under Review',
};

export const OPEN_STATUS = {
  OPEN: 'OPEN',
  CLOSED: 'CLOSED',
  OPENING_SOON: 'OPENING_SOON',
  CLOSING_SOON: 'CLOSING_SOON',
  CLOSED_TODAY: 'CLOSED_TODAY',
};

export const OPEN_STATUS_LABELS = {
  OPEN: 'Open Now',
  CLOSED: 'Closed',
  OPENING_SOON: 'Opening Soon',
  CLOSING_SOON: 'Closing Soon',
  CLOSED_TODAY: 'Closed Today',
};

export const BUSINESS_STATUS = {
  ACTIVE: 'ACTIVE',
  TEMPORARILY_CLOSED: 'TEMPORARILY_CLOSED',
  PERMANENTLY_CLOSED: 'PERMANENTLY_CLOSED',
  SUSPENDED: 'SUSPENDED',
  DRAFT: 'DRAFT',
};

export const BUSINESS_STATUS_VALUES = Object.values(BUSINESS_STATUS);

export const PRICE_RANGE = {
  BUDGET: 'BUDGET',
  MODERATE: 'MODERATE',
  UPSCALE: 'UPSCALE',
};

export const PRICE_RANGE_VALUES = Object.values(PRICE_RANGE);

export const PRICE_RANGE_LABELS = {
  BUDGET: '₹',
  MODERATE: '₹₹',
  UPSCALE: '₹₹₹',
};

export const REPORT_TYPES = [
  'INCORRECT_PRICE',
  'INCORRECT_HOURS',
  'WRONG_LOCATION',
  'DOES_NOT_EXIST',
  'FAKE_BUSINESS',
  'DUPLICATE_LISTING',
  'MISLEADING_INFO',
  'OTHER',
];

export const REPORT_TYPE_LABELS = {
  INCORRECT_PRICE: 'Incorrect price',
  INCORRECT_HOURS: 'Incorrect opening hours',
  WRONG_LOCATION: 'Wrong location',
  DOES_NOT_EXIST: 'Business does not exist',
  FAKE_BUSINESS: 'Fake business',
  DUPLICATE_LISTING: 'Duplicate listing',
  MISLEADING_INFO: 'Misleading information',
  OTHER: 'Other',
};

export const DISPUTE_STATUS = {
  OPEN: 'OPEN',
  OWNER_RESPONDED: 'OWNER_RESPONDED',
  UNDER_REVIEW: 'UNDER_REVIEW',
  RESOLVED: 'RESOLVED',
  CLOSED: 'CLOSED',
};

export const DISPUTE_STATUS_VALUES = Object.values(DISPUTE_STATUS);

export const MODERATION_STATUS = {
  PUBLISHED: 'PUBLISHED',
  PENDING: 'PENDING',
  FLAGGED: 'FLAGGED',
  HIDDEN: 'HIDDEN',
  REMOVED: 'REMOVED',
};

export const MODERATION_STATUS_VALUES = Object.values(MODERATION_STATUS);

export const CLAIM_STATUS = {
  PENDING: 'PENDING',
  UNDER_REVIEW: 'UNDER_REVIEW',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
};

export const CLAIM_STATUS_VALUES = Object.values(CLAIM_STATUS);

export const SUGGESTION_STATUS = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
};

export const SUGGESTION_STATUS_VALUES = Object.values(SUGGESTION_STATUS);

export const DEFAULT_CATEGORIES = [
  { name: 'Restaurant', slug: 'restaurant', icon: 'Utensils', description: 'Full-service dining restaurants and family eateries.', sortOrder: 1 },
  { name: 'Street Food', slug: 'street-food', icon: 'Flame', description: 'Iconic roadside stalls, gupchup, chaat, and local bites.', sortOrder: 2 },
  { name: 'Fast Food', slug: 'fast-food', icon: 'Sandwich', description: 'Quick-service burgers, rolls, momos, and snacks.', sortOrder: 3 },
  { name: 'Café', slug: 'cafe', icon: 'Coffee', description: 'Tea houses, coffee bars, and casual hangouts.', sortOrder: 4 },
  { name: 'Bakery', slug: 'bakery', icon: 'Croissant', description: 'Fresh bread, puffs, cakes, and baked treats.', sortOrder: 5 },
  { name: 'Sweet Shop', slug: 'sweet-shop', icon: 'Candy', description: 'Traditional mithai, desserts, and festive sweets.', sortOrder: 6 },
  { name: 'Juice Shop', slug: 'juice-shop', icon: 'CupSoda', description: 'Fresh fruit juices, shakes, lassi, and coolers.', sortOrder: 7 },
  { name: 'Hotel', slug: 'hotel', icon: 'Building2', description: 'Local hotels, tiffin centers, and homestyle meal spots.', sortOrder: 8 },
];

export const DEFAULT_FOOD_TYPES = [
  { name: 'Gupchup', slug: 'gupchup' },
  { name: 'Chaat', slug: 'chaat' },
  { name: 'Bada Paw', slug: 'bada-paw' },
  { name: 'Momos', slug: 'momos' },
  { name: 'Popcorn', slug: 'popcorn' },
  { name: 'Dahi Bara', slug: 'dahi-bara' },
  { name: 'Pizza', slug: 'pizza' },
  { name: 'Biryani', slug: 'biryani' },
  { name: 'Tea', slug: 'tea' },
  { name: 'Coffee', slug: 'coffee' },
];

export const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const DEFAULT_TIMEZONE = 'Asia/Kolkata';

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MIN_IMAGE_DIMENSION = 100;
export const MAX_IMAGE_DIMENSION = 6000;

export const VERIFICATION_EVIDENCE_TYPES = [
  { value: 'STOREFRONT_PHOTO', label: 'Photo of stall or storefront' },
  { value: 'MENU_BOARD_PHOTO', label: 'Photo of menu board with prices' },
  { value: 'UTILITY_OR_RENT_RECEIPT', label: 'Utility bill or rent receipt (optional)' },
  { value: 'FSSAI_OR_LICENSE', label: 'FSSAI registration / shop license (optional)' },
  { value: 'PHONE_CALLBACK', label: 'Phone / on-site verification note' },
];
