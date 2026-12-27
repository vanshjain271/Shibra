/**
 * Admin Banner Routes - MVP
 */

const express = require('express');
const router = express.Router();
const BannerController = require('../../controllers/banner.controller');
const auth = require('../../middleware/auth.middleware');
const { handleBannerUpload } = require('../../middleware/upload.middleware');
const { cacheResponse, clearOnSuccess } = require('../../middleware/cache.middleware');

const adminBannersCache = cacheResponse({ namespace: 'admin:banners', ttl: 120, cacheControl: 'private, no-store' });
const invalidateBanners = clearOnSuccess('banners', 'admin:banners');

router.get('/', auth.adminOnly, adminBannersCache, BannerController.listAllBanners);
router.post('/', auth.adminOnly, invalidateBanners, handleBannerUpload, BannerController.createBanner);
router.put('/:bannerId', auth.adminOnly, invalidateBanners, handleBannerUpload, BannerController.updateBanner);
router.delete('/:bannerId', auth.adminOnly, invalidateBanners, BannerController.deleteBanner);

module.exports = router;