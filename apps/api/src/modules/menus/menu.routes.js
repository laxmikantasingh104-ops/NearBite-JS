import { Router } from 'express';
import { z } from 'zod';
import { Business, Menu, MenuItem, PriceHistory } from '../../models/index.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { requireAuth, requireBusinessManager } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ApiError } from '../../utils/ApiError.js';
import { recordBusinessChange } from '../../services/auditService.js';

const router = Router();

const createMenuSchema = z.object({
  title: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).optional().default(''),
  sortOrder: z.coerce.number().int().min(0).max(100).optional().default(0),
});

const createMenuItemSchema = z.object({
  menuId: z.string().regex(/^[a-fA-F0-9]{24}$/),
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(400).optional().default(''),
  price: z.coerce.number().min(0).max(100000),
  unit: z.string().trim().max(40).optional().default(''),
  isVeg: z.boolean().optional().default(true),
  isAvailable: z.boolean().optional().default(true),
  isPopular: z.boolean().optional().default(false),
  foodType: z.string().regex(/^[a-fA-F0-9]{24}$/).nullable().optional().default(null),
});

const updateMenuItemSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(400).optional(),
  price: z.coerce.number().min(0).max(100000).optional(),
  priceChangeReason: z.string().trim().max(240).optional().default(''),
  unit: z.string().trim().max(40).optional(),
  isVeg: z.boolean().optional(),
  isAvailable: z.boolean().optional(),
  isPopular: z.boolean().optional(),
});

// Create menu section
router.post(
  '/:businessId/menus',
  requireAuth,
  requireBusinessManager,
  validate({ body: createMenuSchema }),
  asyncHandler(async (req, res) => {
    const menu = await Menu.create({
      business: req.business._id,
      title: req.validatedBody.title,
      description: req.validatedBody.description,
      sortOrder: req.validatedBody.sortOrder,
    });

    await recordBusinessChange({
      businessId: req.business._id,
      changedBy: req.user._id,
      changeType: 'MENU_UPDATED',
      summary: `Added menu section "${menu.title}".`,
    });

    res.status(201).json({ success: true, data: { menu } });
  })
);

// Add menu item
router.post(
  '/:businessId/menu-items',
  requireAuth,
  requireBusinessManager,
  validate({ body: createMenuItemSchema }),
  asyncHandler(async (req, res) => {
    const data = req.validatedBody;
    const menu = await Menu.findOne({ _id: data.menuId, business: req.business._id });
    if (!menu) throw ApiError.notFound('Menu section not found for this business.');

    const now = new Date();
    const item = await MenuItem.create({
      business: req.business._id,
      menu: menu._id,
      name: data.name,
      description: data.description,
      price: data.price,
      unit: data.unit,
      isVeg: data.isVeg,
      isAvailable: data.isAvailable,
      isPopular: data.isPopular,
      foodType: data.foodType,
      priceLastUpdatedAt: now,
      updatedBy: req.user._id,
    });

    await Business.updateOne({ _id: req.business._id }, { $set: { priceLastUpdatedAt: now } });

    await recordBusinessChange({
      businessId: req.business._id,
      changedBy: req.user._id,
      changeType: 'MENU_UPDATED',
      summary: `Added menu item "${item.name}" at ₹${item.price}.`,
    });

    res.status(201).json({ success: true, data: { item } });
  })
);

// Update menu item (preserves immutable PriceHistory whenever price changes!)
router.patch(
  '/:businessId/menu-items/:itemId',
  requireAuth,
  requireBusinessManager,
  validate({ body: updateMenuItemSchema }),
  asyncHandler(async (req, res) => {
    const data = req.validatedBody;
    const item = await MenuItem.findOne({ _id: req.params.itemId, business: req.business._id });
    if (!item) throw ApiError.notFound('Menu item not found.');

    const previousPrice = item.price;
    const priceChanged = data.price !== undefined && Number(data.price) !== Number(previousPrice);

    if (data.name !== undefined) item.name = data.name;
    if (data.description !== undefined) item.description = data.description;
    if (data.unit !== undefined) item.unit = data.unit;
    if (data.isVeg !== undefined) item.isVeg = data.isVeg;
    if (data.isAvailable !== undefined) item.isAvailable = data.isAvailable;
    if (data.isPopular !== undefined) item.isPopular = data.isPopular;

    if (priceChanged) {
      item.price = Number(data.price);
      item.priceLastUpdatedAt = new Date();
    }
    item.updatedBy = req.user._id;
    await item.save();

    if (priceChanged) {
      await PriceHistory.create({
        business: req.business._id,
        menuItem: item._id,
        itemName: item.name,
        previousPrice,
        newPrice: item.price,
        currency: item.currency,
        reason: data.priceChangeReason || 'Updated by business owner',
        changedBy: req.user._id,
        changedAt: item.priceLastUpdatedAt,
      });

      await Business.updateOne(
        { _id: req.business._id },
        { $set: { priceLastUpdatedAt: item.priceLastUpdatedAt } }
      );

      await recordBusinessChange({
        businessId: req.business._id,
        changedBy: req.user._id,
        changeType: 'PRICE_UPDATED',
        summary: `Price of "${item.name}" changed from ₹${previousPrice} to ₹${item.price}.`,
        previousValue: { price: previousPrice },
        newValue: { price: item.price },
      });
    }

    res.json({ success: true, data: { item, priceChanged } });
  })
);

// Delete menu item
router.delete(
  '/:businessId/menu-items/:itemId',
  requireAuth,
  requireBusinessManager,
  asyncHandler(async (req, res) => {
    const deleted = await MenuItem.findOneAndDelete({
      _id: req.params.itemId,
      business: req.business._id,
    });
    if (!deleted) throw ApiError.notFound('Menu item not found.');

    await recordBusinessChange({
      businessId: req.business._id,
      changedBy: req.user._id,
      changeType: 'MENU_UPDATED',
      summary: `Removed menu item "${deleted.name}".`,
    });

    res.json({ success: true, data: { message: 'Menu item removed.' } });
  })
);

// Public price history for transparency
router.get(
  '/:businessId/price-history',
  asyncHandler(async (req, res) => {
    const history = await PriceHistory.find({ business: req.params.businessId })
      .sort({ changedAt: -1 })
      .limit(50)
      .select('itemName previousPrice newPrice currency reason changedAt menuItem')
      .lean();
    res.json({ success: true, data: { history } });
  })
);

export default router;
