/**
 * Admin Coupon & Discount Routes - MVP
 */

const express = require('express');
const router = express.Router();
const AdminCouponController = require('../../controllers/admin-coupon.controller');
const auth = require('../../middleware/auth.middleware');
const { cacheResponse, clearOnSuccess } = require('../../middleware/cache.middleware');

const adminCouponsCache = cacheResponse({ namespace: 'admin:coupons', ttl: 60, cacheControl: 'private, no-store' });
const invalidateCoupons = clearOnSuccess('admin:coupons');

// Coupon management
router.get('/coupons', auth.adminOnly, adminCouponsCache, AdminCouponController.listCoupons);
router.post('/coupons', auth.adminOnly, invalidateCoupons, AdminCouponController.createCoupon);
router.put('/coupons/:couponId', auth.adminOnly, invalidateCoupons, AdminCouponController.updateCoupon);
router.delete('/coupons/:couponId', auth.adminOnly, invalidateCoupons, AdminCouponController.deleteCoupon);

// Discount management
router.get('/discounts', auth.adminOnly, adminCouponsCache, AdminCouponController.listDiscounts);
router.post('/discounts', auth.adminOnly, invalidateCoupons, AdminCouponController.createDiscount);

module.exports = router;