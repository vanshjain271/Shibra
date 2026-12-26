/**
 * Banner Routes - MVP (Public)
 */

const express = require('express');
const { cacheResponse } = require('../middleware/cache.middleware');
const router = express.Router();
const BannerController = require('../controllers/banner.controller');

const bannersCache = cacheResponse({
  namespace: 'banners',
  ttl: 120,
  cacheControl: 'public, max-age=30, s-maxage=120, stale-while-revalidate=300',
});

router.get('/', bannersCache, BannerController.getActiveBanners);
router.post('/:bannerId/view', BannerController.trackView);
router.post('/:bannerId/click', BannerController.trackClick);

module.exports = router;