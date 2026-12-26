/**
 * Admin Analytics Routes - MVP
 */

const express = require('express');
const router = express.Router();
const AnalyticsController = require('../../controllers/analytics.controller');
const auth = require('../../middleware/auth.middleware');
const { cacheResponse } = require('../../middleware/cache.middleware');

const analyticsCache = cacheResponse({ namespace: 'admin:analytics', ttl: 60, cacheControl: 'private, no-store' });

// Dashboard overview
router.get('/dashboard', auth.adminOnly, analyticsCache, AnalyticsController.getDashboardOverview);

// Sales analytics
router.get('/sales', auth.adminOnly, analyticsCache, AnalyticsController.getSalesAnalytics);

// User analytics
router.get('/users', auth.adminOnly, analyticsCache, AnalyticsController.getUserAnalytics);

// Abandoned cart analytics
router.get('/abandoned-carts', auth.adminOnly, analyticsCache, AnalyticsController.getAbandonedCartAnalytics);

// Low stock alerts
router.get('/low-stock', auth.adminOnly, analyticsCache, AnalyticsController.getLowStockAlerts);

// Product performance
router.get('/products', auth.adminOnly, analyticsCache, AnalyticsController.getProductPerformance);

// Order trends
router.get('/trends', auth.adminOnly, analyticsCache, AnalyticsController.getOrderTrends);

module.exports = router;