/**
 * Public Settings Routes
 */

const express = require('express');
const router = express.Router();
const StoreSettings = require('../models/StoreSettings');
const { cacheResponse } = require('../middleware/cache.middleware');

const settingsCache = cacheResponse({
  namespace: 'settings',
  ttl: 300,
  cacheControl: 'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
});

// Get public store settings (Ticker, etc.)
router.get('/', settingsCache, async (req, res) => {
    try {
        const settings = await StoreSettings.getSettings();
        res.json({ success: true, data: settings });
    } catch (error) {
        console.error('Public Settings Get Error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch settings' });
    }
});

module.exports = router;
