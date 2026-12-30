import fs from 'fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { DEFAULT_CATEGORIES, DEFAULT_FOOD_TYPES, ROLES } from '@nearbite/shared';
import { createApp } from '../src/app.js';
import { Category, FoodType, PriceHistory, User } from '../src/models/index.js';

let mongoServer;
let app;
let categoryId;
let gupchupId;

let ownerToken;
let owner2Token;
let customerToken;
let adminToken;
let createdBusinessId;
let createdBusinessSlug;
let menuItemId;
let createdReviewId;
let createdDisputeId;

const LOCAL_MONGOD_PATH = 'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe';

beforeAll(async () => {
const binaryOpts = fs.existsSync(LOCAL_MONGOD_PATH)
  ? { systemBinary: LOCAL_MONGOD_PATH, version: '8.0.13' }
  : { version: '8.0.13' };

  mongoServer = await MongoMemoryServer.create({
    binary: binaryOpts,
  });

  await mongoose.connect(mongoServer.getUri());

  app = createApp();

  // Seed categories & food types
  const cats = await Category.insertMany(DEFAULT_CATEGORIES);
  const fts = await FoodType.insertMany(DEFAULT_FOOD_TYPES);
  categoryId = String(cats.find((c) => c.slug === 'street-food')._id);
  gupchupId = String(fts.find((f) => f.slug === 'gupchup')._id);

  // Sync geospatial and unique indexes
  await mongoose.connection.syncIndexes();

  // Create seeded admin directly in DB (never via public register)
  const adminHash = await bcrypt.hash('AdminStrong!123', 10);
  await User.create({
    name: 'Test Admin',
    email: 'admin-test@nearbite.example',
    passwordHash: adminHash,
    role: ROLES.ADMIN,
    isEmailVerified: true,
    isActive: true,
  });
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('NearBite Full-Stack API Integration Tests', () => {
  it('GET /api/v1/health returns ok and connected DB', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.database.status).toBe('connected');
  });

  it('registers customer, owner1, owner2 and never assigns ADMIN role via public registration', async () => {
    const cust = await request(app).post('/api/v1/auth/register').send({
      name: 'Customer One',
      email: 'cust1@nearbite.example',
      password: 'Password123',
      accountType: 'CUSTOMER',
      role: 'ADMIN', // attempted privilege escalation must be ignored
    });
    expect(cust.status).toBe(201);
    expect(cust.body.data.user.role).toBe('CUSTOMER');
    customerToken = cust.body.data.accessToken;

    const o1 = await request(app).post('/api/v1/auth/register').send({
      name: 'Owner One',
      email: 'owner1@nearbite.example',
      password: 'Password123',
      accountType: 'OWNER',
    });
    expect(o1.status).toBe(201);
    expect(o1.body.data.user.role).toBe('OWNER');
    ownerToken = o1.body.data.accessToken;

    const o2 = await request(app).post('/api/v1/auth/register').send({
      name: 'Owner Two',
      email: 'owner2@nearbite.example',
      password: 'Password123',
      accountType: 'OWNER',
    });
    expect(o2.status).toBe(201);
    owner2Token = o2.body.data.accessToken;

    const adm = await request(app).post('/api/v1/auth/login').send({
      email: 'admin-test@nearbite.example',
      password: 'AdminStrong!123',
    });
    expect(adm.status).toBe(200);
    adminToken = adm.body.data.accessToken;
  });

  it('rejects invalid login credentials', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'cust1@nearbite.example',
      password: 'WrongPassword99',
    });
    expect(res.status).toBe(401);
  });

  it('creates a business as COMMUNITY_ADDED (never auto OWNER_VERIFIED)', async () => {
    const res = await request(app)
      .post('/api/v1/businesses')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Test Gupchup Stall',
        description: 'Crisp evening gupchup and chaat',
        category: categoryId,
        foodTypes: [gupchupId],
        address: {
          street: 'Main Road',
          area: 'Saheed Nagar',
          city: 'Bhubaneswar',
          state: 'Odisha',
        },
        longitude: 85.845,
        latitude: 20.291,
        priceRange: 'BUDGET',
      });
    expect(res.status).toBe(201);
    expect(res.body.data.business.verificationStatus).toBe('COMMUNITY_ADDED');
    createdBusinessId = res.body.data.business.id;
    createdBusinessSlug = res.body.data.business.slug;
  });

  it('blocks unauthorized owner from editing another owner business (resource-level RBAC)', async () => {
    const res = await request(app)
      .patch(`/api/v1/businesses/${createdBusinessId}`)
      .set('Authorization', `Bearer ${owner2Token}`)
      .send({ name: 'Hijacked Name' });
    expect(res.status).toBe(403);
  });

  it('supports real MongoDB 2dsphere geospatial nearby search with server-computed distance', async () => {
    const res = await request(app).get('/api/v1/businesses').query({
      lat: 20.2906,
      lng: 85.8442,
      radiusKm: 5,
      sort: 'distance',
    });
    expect(res.status).toBe(200);
    expect(res.body.data.items.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data.items[0].distanceMeters).toBeGreaterThan(0);
    expect(res.body.data.items[0].distanceMeters).toBeLessThan(500);

    // Search far away (should return 0 results)
    const far = await request(app).get('/api/v1/businesses').query({
      lat: 12.9784,
      lng: 77.6408,
      radiusKm: 5,
    });
    expect(far.status).toBe(200);
    expect(far.body.data.items.length).toBe(0);
  });

  it('adds menu item and preserves immutable PriceHistory on price change', async () => {
    const detail = await request(app).get(`/api/v1/businesses/slug/${createdBusinessSlug}`);
    const menuId = detail.body.data.menus[0].id;

    const addItem = await request(app)
      .post(`/api/v1/businesses/${createdBusinessId}/menu-items`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ menuId, name: 'Suji Gupchup', price: 20, unit: '6 pcs', isVeg: true });
    expect(addItem.status).toBe(201);
    menuItemId = addItem.body.data.item._id;

    const update = await request(app)
      .patch(`/api/v1/businesses/${createdBusinessId}/menu-items/${menuItemId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ price: 25, priceChangeReason: 'Ingredient cost increase' });
    expect(update.status).toBe(200);
    expect(update.body.data.priceChanged).toBe(true);

    const history = await PriceHistory.find({ menuItem: menuItemId }).lean();
    expect(history.length).toBe(1);
    expect(history[0].previousPrice).toBe(20);
    expect(history[0].newPrice).toBe(25);
  });

  it('persists favorites and prevents duplicates', async () => {
    const add1 = await request(app)
      .post(`/api/v1/favorites/${createdBusinessId}`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(add1.status).toBe(201);

    const add2 = await request(app)
      .post(`/api/v1/favorites/${createdBusinessId}`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(add2.status).toBe(200);
    expect(add2.body.data.alreadySaved).toBe(true);

    const list = await request(app)
      .get('/api/v1/favorites')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(list.body.data.items.length).toBe(1);
  });

  it('allows review creation, blocks owner deletion, and allows owner reply', async () => {
    const rev = await request(app)
      .post(`/api/v1/reviews/business/${createdBusinessId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ rating: 3, comment: 'Good taste but a little spicy for me.' });
    expect(rev.status).toBe(201);
    createdReviewId = rev.body.data.review._id;

    // Duplicate review blocked
    const dup = await request(app)
      .post(`/api/v1/reviews/business/${createdBusinessId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ rating: 5, comment: 'Trying to review twice.' });
    expect(dup.status).toBe(409);

    // Owner CANNOT delete negative review
    const delAttempt = await request(app)
      .delete(`/api/v1/reviews/${createdReviewId}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(delAttempt.status).toBe(403);

    // Owner CAN reply
    const reply = await request(app)
      .post(`/api/v1/reviews/${createdReviewId}/respond`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ text: 'Thank you for visiting! We can make mild spice on request.' });
    expect(reply.status).toBe(200);
  });

  it('handles private report & dispute workflow and blocks unauthorized viewers', async () => {
    const rep = await request(app)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        businessId: createdBusinessId,
        reportType: 'INCORRECT_PRICE',
        description: 'Stall menu board shows ₹30 instead of ₹25.',
        reportedPrice: 30,
      });
    expect(rep.status).toBe(201);
    createdDisputeId = rep.body.data.dispute._id;

    // Unrelated owner2 CANNOT inspect private dispute
    const blocked = await request(app)
      .get(`/api/v1/disputes/${createdDisputeId}`)
      .set('Authorization', `Bearer ${owner2Token}`);
    expect(blocked.status).toBe(403);

    // Real owner responds privately
    const ownerResp = await request(app)
      .post(`/api/v1/disputes/${createdDisputeId}/owner-response`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ text: 'We will double check and update the board this evening.' });
    expect(ownerResp.status).toBe(200);
    expect(ownerResp.body.data.dispute.status).toBe('OWNER_RESPONDED');
  });

  it('protects admin routes from customers/owners and allows admin moderation with audit logs', async () => {
    const forbidden = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(forbidden.status).toBe(403);

    const ok = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(ok.status).toBe(200);

    const resolve = await request(app)
      .post(`/api/v1/admin/disputes/${createdDisputeId}/resolve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'RESOLVED', decision: 'Verified updated price with business owner.' });
    expect(resolve.status).toBe(200);

    const audit = await request(app)
      .get('/api/v1/admin/audit-logs')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(audit.status).toBe(200);
    expect(audit.body.data.logs.some((l) => l.action === 'DISPUTE_RESOLVED')).toBe(true);
  });
});
