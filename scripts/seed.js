/**
 * Idempotent demo data seeder for NearBite.
 * Run from workspace root: npm run seed
 * Safe to run multiple times without creating duplicate records.
 */
import bcrypt from 'bcryptjs';
import {
  BUSINESS_STATUS,
  DEFAULT_CATEGORIES,
  DEFAULT_FOOD_TYPES,
  ROLES,
  VERIFICATION_STATUS,
} from '@nearbite/shared';
import { connectDatabase, disconnectDatabase } from '../apps/api/src/config/database.js';
import { env } from '../apps/api/src/config/env.js';
import {
  Business,
  BusinessHour,
  BusinessPhoto,
  Category,
  FoodType,
  Menu,
  MenuItem,
  PriceHistory,
  Review,
  User,
} from '../apps/api/src/models/index.js';

const DEMO_USERS = [
  {
    name: 'Priya Mohanty',
    email: 'customer@nearbite.example',
    role: ROLES.CUSTOMER,
    phone: '9876543210',
    password: 'DemoUser@123',
  },
  {
    name: 'Ramesh Sahoo',
    email: 'owner@nearbite.example',
    role: ROLES.OWNER,
    phone: '9861012345',
    password: 'DemoOwner@123',
  },
  {
    name: 'NearBite Admin',
    email: env.ADMIN_SEED_EMAIL || 'admin@nearbite.example',
    role: ROLES.ADMIN,
    phone: '9000000001',
    password: process.env.ADMIN_SEED_PASSWORD || 'ChangeThisStrongPassword!123',
  },
];

const DEMO_BUSINESSES = [
  {
    name: 'Sahoo Bhai Gupchup & Chaat Corner',
    slug: 'sahoo-bhai-gupchup-chaat-corner',
    description:
      'Beloved evening street-food stall in Saheed Nagar serving crisp suji gupchup with tangy pudina and tamarind water, aloo dum dahi bara, and freshly tossed matar chaat.',
    categorySlug: 'street-food',
    foodTypeSlugs: ['gupchup', 'chaat', 'dahi-bara'],
    ownedByDemoOwner: true,
    verificationStatus: VERIFICATION_STATUS.OWNER_VERIFIED,
    isFeatured: true,
    priceRange: 'BUDGET',
    averageCostForTwo: 120,
    address: {
      street: 'Near Janpath Main Road, Block A',
      landmark: 'Opposite Bhawani Enclave Gate',
      area: 'Saheed Nagar',
      city: 'Bhubaneswar',
      state: 'Odisha',
      postalCode: '751007',
    },
    coordinates: [85.8451, 20.2912], // [lng, lat]
    phone: '9861012345',
    coverPhotoUrl: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=1200&q=80',
    hours: { defaultOpen: '15:30', defaultClose: '22:00', closedDays: [] },
    menuTitle: 'Evening Chaat Counter',
    items: [
      { name: 'Suji Gupchup (6 pcs)', price: 20, unit: 'plate', isVeg: true, isPopular: true, foodTypeSlug: 'gupchup', description: 'Crisp semolina puris with spiced potato filling and chilled jaljeera.' },
      { name: 'Matar Dahi Chaat', price: 40, unit: 'plate', isVeg: true, isPopular: true, foodTypeSlug: 'chaat', description: 'Warm yellow peas topped with sweet curd, chutneys, and crunchy sev.' },
      { name: 'Cuttack Style Dahi Bara Aloo Dum', price: 50, unit: 'plate', isVeg: true, isPopular: true, foodTypeSlug: 'dahi-bara', description: 'Soft lentil vadas soaked in spiced dahi with spicy aloo dum and ghugni.' },
      { name: 'Papdi Chaat', price: 45, unit: 'plate', isVeg: true, isPopular: false, foodTypeSlug: 'chaat', description: 'Crispy flour crackers layered with potato, yogurt, and pomegranate.' },
    ],
  },
  {
    name: 'Kalinga Spice Kitchen',
    slug: 'kalinga-spice-kitchen',
    description:
      'Family-friendly local restaurant known for aromatic dum biryani, charcoal kebabs, and homestyle Odia thalis prepared with fresh local spices.',
    categorySlug: 'restaurant',
    foodTypeSlugs: ['biryani'],
    ownedByDemoOwner: true,
    verificationStatus: VERIFICATION_STATUS.INFORMATION_VERIFIED,
    isFeatured: true,
    priceRange: 'MODERATE',
    averageCostForTwo: 550,
    address: {
      street: 'Plot 42, KIIT Square Road',
      landmark: 'Next to Infocity Avenue',
      area: 'Patia',
      city: 'Bhubaneswar',
      state: 'Odisha',
      postalCode: '751024',
    },
    coordinates: [85.8258, 20.3541],
    phone: '9437011223',
    coverPhotoUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=1200&q=80',
    hours: { defaultOpen: '12:00', defaultClose: '23:00', closedDays: [] },
    menuTitle: 'Main Course & Biryani',
    items: [
      { name: 'Hyderabadi Chicken Dum Biryani', price: 240, unit: 'full', isVeg: false, isPopular: true, foodTypeSlug: 'biryani', description: 'Slow-cooked basmati rice layered with saffron and spiced chicken.' },
      { name: 'Paneer Tikka Biryani', price: 210, unit: 'full', isVeg: true, isPopular: true, foodTypeSlug: 'biryani', description: 'Smoky grilled paneer cubes folded into fragrant masala rice.' },
      { name: 'Special Dalma & Rice Thali', price: 180, unit: 'thali', isVeg: true, isPopular: false, description: 'Traditional Odia lentil stew with vegetables, steamed rice, and saga bhaja.' },
    ],
  },
  {
    name: 'Kettle & Crumb Roasters',
    slug: 'kettle-and-crumb-roasters',
    description:
      'Warm neighborhood café offering small-batch South Indian filter coffee, masala chai, wood-fired personal pizzas, and baked puffs.',
    categorySlug: 'cafe',
    foodTypeSlugs: ['coffee', 'tea', 'pizza'],
    ownedByDemoOwner: false,
    verificationStatus: VERIFICATION_STATUS.OWNER_VERIFIED,
    isFeatured: true,
    priceRange: 'MODERATE',
    averageCostForTwo: 420,
    address: {
      street: '14 Kharvel Nagar Lane 3',
      landmark: 'Near Master Canteen Bus Stand',
      area: 'Master Canteen',
      city: 'Bhubaneswar',
      state: 'Odisha',
      postalCode: '751001',
    },
    coordinates: [85.8424, 20.2695],
    phone: '9937223344',
    coverPhotoUrl: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=1200&q=80',
    hours: { defaultOpen: '08:00', defaultClose: '22:30', closedDays: [1] },
    menuTitle: 'Brews & Oven Bites',
    items: [
      { name: 'Kulhad Masala Chai', price: 35, unit: 'cup', isVeg: true, isPopular: true, foodTypeSlug: 'tea', description: 'Fresh ginger, crushed cardamom, and strong Assam tea in clay cups.' },
      { name: 'Filter Coffee', price: 65, unit: 'cup', isVeg: true, isPopular: true, foodTypeSlug: 'coffee', description: 'Traditional brass-tumbler decoction coffee frothed to order.' },
      { name: 'Classic Margherita Pizza', price: 220, unit: '8 inch', isVeg: true, isPopular: true, foodTypeSlug: 'pizza', description: 'Hand-stretched crust with tomato basil sauce and fresh mozzarella.' },
    ],
  },
  {
    name: 'Mumbai Express Bada Paw',
    slug: 'mumbai-express-bada-paw',
    description:
      'Quick bite stall known for buttery toasted pav stuffed with crisp spiced batata vada, garlic dry chutney, and fried green chilies.',
    categorySlug: 'fast-food',
    foodTypeSlugs: ['bada-paw', 'momos'],
    ownedByDemoOwner: false,
    verificationStatus: VERIFICATION_STATUS.COMMUNITY_ADDED,
    isFeatured: false,
    priceRange: 'BUDGET',
    averageCostForTwo: 100,
    address: {
      street: 'Market Building West Corner',
      landmark: 'Near Unit 2 Park',
      area: 'Master Canteen',
      city: 'Bhubaneswar',
      state: 'Odisha',
      postalCode: '751009',
    },
    coordinates: [85.8371, 20.2669],
    phone: '9861998877',
    coverPhotoUrl: 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=1200&q=80',
    hours: { defaultOpen: '11:00', defaultClose: '21:30', closedDays: [] },
    menuTitle: 'Quick Street Bites',
    items: [
      { name: 'Classic Bada Paw', price: 25, unit: 'piece', isVeg: true, isPopular: true, foodTypeSlug: 'bada-paw', description: 'Hot batata vada in fresh ladi pav with spicy garlic chutney.' },
      { name: 'Cheese Butter Bada Paw', price: 45, unit: 'piece', isVeg: true, isPopular: false, foodTypeSlug: 'bada-paw', description: 'Toasted in salted butter with melted cheese slice.' },
      { name: 'Steamed Veg Momos (6 pcs)', price: 60, unit: 'plate', isVeg: true, isPopular: true, foodTypeSlug: 'momos', description: 'Soft dumplings served with fiery roasted tomato-garlic chutney.' },
    ],
  },
  {
    name: 'Nimapara Mishtanna Bhandar',
    slug: 'nimapara-mishtanna-bhandar',
    description:
      'Heritage sweet shop serving fresh chhena poda, warm rasagola, kheer, and festive dry sweets made every morning.',
    categorySlug: 'sweet-shop',
    foodTypeSlugs: [],
    ownedByDemoOwner: false,
    verificationStatus: VERIFICATION_STATUS.INFORMATION_VERIFIED,
    isFeatured: true,
    priceRange: 'BUDGET',
    averageCostForTwo: 180,
    address: {
      street: 'Lewis Road Main Crossing',
      landmark: 'Near Mausimaa Square',
      area: 'Old Town',
      city: 'Bhubaneswar',
      state: 'Odisha',
      postalCode: '751014',
    },
    coordinates: [85.8348, 20.2412],
    phone: '9437889900',
    coverPhotoUrl: 'https://images.unsplash.com/photo-1589119908995-c6838fa14691?w=1200&q=80',
    hours: { defaultOpen: '07:00', defaultClose: '21:30', closedDays: [] },
    menuTitle: 'Fresh Mithai Counter',
    items: [
      { name: 'Chhena Poda', price: 110, unit: '250 g', isVeg: true, isPopular: true, description: 'Caramelized baked cottage cheese cake flavored with cardamom.' },
      { name: 'Warm Pahala Rasagola', price: 20, unit: 'piece', isVeg: true, isPopular: true, description: 'Spongy chhena dumplings simmered in light cardamom syrup.' },
    ],
  },
  {
    name: 'FreshPress Juice & Lassi Bar',
    slug: 'freshpress-juice-lassi-bar',
    description:
      'Clean neighborhood juice counter serving thick malai lassi, seasonal mango shakes, cold-pressed orange juice, and sugarcane coolers.',
    categorySlug: 'juice-shop',
    foodTypeSlugs: [],
    ownedByDemoOwner: false,
    verificationStatus: VERIFICATION_STATUS.COMMUNITY_ADDED,
    isFeatured: false,
    priceRange: 'BUDGET',
    averageCostForTwo: 140,
    address: {
      street: 'Saheed Nagar Market Complex',
      landmark: 'Near Petrol Pump',
      area: 'Saheed Nagar',
      city: 'Bhubaneswar',
      state: 'Odisha',
      postalCode: '751007',
    },
    coordinates: [85.8475, 20.2891],
    phone: '9776112233',
    coverPhotoUrl: 'https://images.unsplash.com/photo-1546173159-315724a31696?w=1200&q=80',
    hours: { defaultOpen: '09:00', defaultClose: '22:00', closedDays: [] },
    menuTitle: 'Fresh Drinks',
    items: [
      { name: 'Special Malai Lassi', price: 50, unit: 'glass', isVeg: true, isPopular: true, description: 'Thick churned yogurt crowned with rabdi, dry fruits, and saffron.' },
      { name: 'Fresh Mosambi Juice', price: 60, unit: 'glass', isVeg: true, isPopular: false, description: 'Pressed fresh with zero added water or preservatives.' },
    ],
  },
  {
    name: 'Oven Fresh Local Bakery',
    slug: 'oven-fresh-local-bakery',
    description:
      'Neighborhood bakery baking soft pav, vegetable patties, cream rolls, butter cookies, and custom birthday cakes daily.',
    categorySlug: 'bakery',
    foodTypeSlugs: ['pizza', 'coffee'],
    ownedByDemoOwner: false,
    verificationStatus: VERIFICATION_STATUS.COMMUNITY_ADDED,
    isFeatured: false,
    priceRange: 'BUDGET',
    averageCostForTwo: 200,
    address: {
      street: 'Buxi Bazar Main Street',
      landmark: 'Near GPO Circle',
      area: 'Buxi Bazar',
      city: 'Cuttack',
      state: 'Odisha',
      postalCode: '753001',
    },
    coordinates: [85.8764, 20.4658],
    phone: '9861556677',
    coverPhotoUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=1200&q=80',
    hours: { defaultOpen: '07:30', defaultClose: '21:00', closedDays: [] },
    menuTitle: 'Baked Daily',
    items: [
      { name: 'Crispy Veg Puff', price: 25, unit: 'piece', isVeg: true, isPopular: true, description: 'Flaky golden puff pastry filled with spiced potato and peas.' },
      { name: 'Butter Cream Roll', price: 20, unit: 'piece', isVeg: true, isPopular: false, description: 'Classic bakery puff cone filled with vanilla cream.' },
    ],
  },
  {
    name: 'Night Owl Momos & Popcorn Cart',
    slug: 'night-owl-momos-popcorn-cart',
    description:
      'Late-evening hangout spot serving fiery tandoori momos, butter caramel popcorn, and masala cold drinks till midnight.',
    categorySlug: 'street-food',
    foodTypeSlugs: ['momos', 'popcorn', 'tea'],
    ownedByDemoOwner: false,
    verificationStatus: VERIFICATION_STATUS.COMMUNITY_ADDED,
    isFeatured: false,
    priceRange: 'BUDGET',
    averageCostForTwo: 160,
    address: {
      street: 'Patia Big Bazaar Lane',
      landmark: 'Near Damana Square',
      area: 'Patia',
      city: 'Bhubaneswar',
      state: 'Odisha',
      postalCode: '751016',
    },
    coordinates: [85.8211, 20.3359],
    phone: '9090901212',
    coverPhotoUrl: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=1200&q=80',
    // Overnight hours demo (17:00 -> 01:00)
    hours: { defaultOpen: '17:00', defaultClose: '01:00', closedDays: [] },
    menuTitle: 'Late Night Snacks',
    items: [
      { name: 'Tandoori Chicken Momos (8 pcs)', price: 110, unit: 'plate', isVeg: false, isPopular: true, foodTypeSlug: 'momos', description: 'Charred in spicy tandoor marinade with mint chutney.' },
      { name: 'Butter Salted Popcorn Tub', price: 40, unit: 'tub', isVeg: true, isPopular: true, foodTypeSlug: 'popcorn', description: 'Freshly popped golden corn tossed in warm butter.' },
    ],
  },
];

async function runSeed() {
  await connectDatabase();
  console.log('[Seed] Connected to MongoDB.');

  // 1. Seed Categories
  const categoryMap = new Map();
  for (const cat of DEFAULT_CATEGORIES) {
    const doc = await Category.findOneAndUpdate(
      { slug: cat.slug },
      { $setOnInsert: cat },
      { upsert: true, new: true }
    );
    categoryMap.set(cat.slug, doc);
  }
  console.log(`[Seed] Ensured ${categoryMap.size} categories.`);

  // 2. Seed FoodTypes
  const foodTypeMap = new Map();
  for (const ft of DEFAULT_FOOD_TYPES) {
    const doc = await FoodType.findOneAndUpdate(
      { slug: ft.slug },
      { $setOnInsert: ft },
      { upsert: true, new: true }
    );
    foodTypeMap.set(ft.slug, doc);
  }
  console.log(`[Seed] Ensured ${foodTypeMap.size} food types.`);

  // 3. Seed Users
  const userMap = new Map();
  for (const u of DEMO_USERS) {
    let doc = await User.findOne({ email: u.email });
    if (!doc) {
      const passwordHash = await bcrypt.hash(u.password, 10);
      doc = await User.create({
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        passwordHash,
        isEmailVerified: true,
        isActive: true,
      });
    }
    userMap.set(u.role, doc);
  }
  const customer = userMap.get(ROLES.CUSTOMER);
  const owner = userMap.get(ROLES.OWNER);
  console.log('[Seed] Ensured demo customer, owner, and admin users.');

  // 4. Seed Businesses, Hours, Menus, Items, Photos, and Reviews
  for (const bData of DEMO_BUSINESSES) {
    const categoryDoc = categoryMap.get(bData.categorySlug);
    const foodTypeIds = (bData.foodTypeSlugs || [])
      .map((s) => foodTypeMap.get(s)?._id)
      .filter(Boolean);

    let business = await Business.findOne({ slug: bData.slug });
    if (!business) {
      business = await Business.create({
        name: bData.name,
        slug: bData.slug,
        description: bData.description,
        category: categoryDoc._id,
        foodTypes: foodTypeIds,
        owner: bData.ownedByDemoOwner ? owner._id : null,
        createdBy: owner._id,
        address: bData.address,
        location: { type: 'Point', coordinates: bData.coordinates },
        contact: { phone: bData.phone },
        priceRange: bData.priceRange,
        averageCostForTwo: bData.averageCostForTwo,
        priceLastUpdatedAt: new Date(),
        verificationStatus: bData.verificationStatus,
        status: BUSINESS_STATUS.ACTIVE,
        isFeatured: bData.isFeatured,
        coverPhotoUrl: bData.coverPhotoUrl,
        coverPhotoAlt: bData.name,
      });

      // Weekly hours
      for (let day = 0; day <= 6; day += 1) {
        const isClosed = bData.hours.closedDays.includes(day);
        await BusinessHour.create({
          business: business._id,
          dayOfWeek: day,
          isClosed,
          periods: isClosed
            ? []
            : [{ openTime: bData.hours.defaultOpen, closeTime: bData.hours.defaultClose }],
        });
      }

      // Cover Photo record
      await BusinessPhoto.create({
        business: business._id,
        uploadedBy: owner._id,
        url: bData.coverPhotoUrl,
        storageKey: `seed/${bData.slug}`,
        storageProvider: 'external-unsplash',
        mimeType: 'image/jpeg',
        caption: bData.name,
        photoType: 'COVER',
        isApproved: true,
      });

      // Menu & Menu Items
      const menu = await Menu.create({
        business: business._id,
        title: bData.menuTitle,
        description: 'Sample listed prices — please confirm with the business.',
        sortOrder: 0,
      });

      for (const item of bData.items) {
        const createdItem = await MenuItem.create({
          business: business._id,
          menu: menu._id,
          name: item.name,
          description: item.description || '',
          price: item.price,
          unit: item.unit || '',
          isVeg: item.isVeg ?? true,
          isPopular: item.isPopular ?? false,
          foodType: item.foodTypeSlug ? foodTypeMap.get(item.foodTypeSlug)?._id || null : null,
          priceLastUpdatedAt: new Date(),
          updatedBy: owner._id,
        });

        // Add one sample price history record for transparency demo
        if (bData.slug === 'sahoo-bhai-gupchup-chaat-corner' && item.foodTypeSlug === 'chaat') {
          await PriceHistory.create({
            business: business._id,
            menuItem: createdItem._id,
            itemName: createdItem.name,
            previousPrice: 35,
            newPrice: item.price,
            reason: 'Updated listed price due to ingredient costs',
            changedBy: owner._id,
            changedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
          });
        }
      }

      // Seed one authentic sample review from demo customer on non-owned or owned spots
      if (!bData.ownedByDemoOwner || bData.slug === 'sahoo-bhai-gupchup-chaat-corner') {
        await Review.create({
          business: business._id,
          author: customer._id,
          rating: bData.isFeatured ? 5 : 4,
          title: 'Great local flavor',
          comment:
            'Freshly prepared, accurate timings, and fair listed prices. Worth checking out when you are nearby.',
          moderationStatus: 'PUBLISHED',
        });
        await Business.updateOne(
          { _id: business._id },
          { $set: { averageRating: bData.isFeatured ? 5 : 4, reviewCount: 1 } }
        );
      }
    }
  }

  console.log(`[Seed] Ensured ${DEMO_BUSINESSES.length} sample local food businesses.`);
  console.log('\nDemo accounts created (local testing only):');
  console.log('  Customer : customer@nearbite.example / DemoUser@123');
  console.log('  Owner    : owner@nearbite.example    / DemoOwner@123');
  console.log(`  Admin    : ${env.ADMIN_SEED_EMAIL || 'admin@nearbite.example'} / (ADMIN_SEED_PASSWORD)`);

  await disconnectDatabase();
}

runSeed().catch(async (err) => {
  console.error('[Seed] Failed:', err);
  await disconnectDatabase();
  process.exit(1);
});
