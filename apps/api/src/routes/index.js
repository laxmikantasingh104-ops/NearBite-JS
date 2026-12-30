import { Router } from 'express';
import catalogRoutes from '../modules/categories/catalog.routes.js';
import authRoutes from '../modules/auth/auth.routes.js';
import businessRoutes from '../modules/businesses/business.routes.js';
import menuRoutes from '../modules/menus/menu.routes.js';
import favoriteRoutes from '../modules/favorites/favorite.routes.js';
import reviewRoutes from '../modules/reviews/review.routes.js';
import reportRoutes from '../modules/reports/report.routes.js';
import disputeRoutes from '../modules/disputes/dispute.routes.js';
import ownerRoutes from '../modules/owner/owner.routes.js';
import uploadRoutes from '../modules/uploads/upload.routes.js';
import notificationRoutes from '../modules/notifications/notification.routes.js';
import adminRoutes from '../modules/admin/admin.routes.js';

const router = Router();

router.use('/', catalogRoutes);
router.use('/auth', authRoutes);
router.use('/businesses', businessRoutes);
router.use('/businesses', menuRoutes);
router.use('/businesses', uploadRoutes);
router.use('/favorites', favoriteRoutes);
router.use('/reviews', reviewRoutes);
router.use('/reports', reportRoutes);
router.use('/disputes', disputeRoutes);
router.use('/owner', ownerRoutes);
router.use('/notifications', notificationRoutes);
router.use('/admin', adminRoutes);

export default router;
