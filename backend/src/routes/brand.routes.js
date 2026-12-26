/**
 * Brand Routes - Public
 * GET endpoints for fetching brands
 */

const express = require('express');
const { cacheResponse } = require('../middleware/cache.middleware');
const router = express.Router();
const Brand = require('../models/Brand');

const brandsCache = cacheResponse({
  namespace: 'brands',
  ttl: 300,
  cacheControl: 'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
});

/**
 * GET /api/v1/brands
 * Get all active brands
 */
router.get('/', brandsCache, async (req, res) => {
    try {
        const brands = await Brand.find({ isActive: true })
            .sort('sortOrder name')
            .lean();

        res.json({
            success: true,
            data: { brands }
        });
    } catch (error) {
        console.error('Get brands error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch brands'
        });
    }
});

/**
 * GET /api/v1/brands/:id
 * Get single brand
 */
router.get('/:id', brandsCache, async (req, res) => {
    try {
        const brand = await Brand.findById(req.params.id);

        if (!brand) {
            return res.status(404).json({
                success: false,
                message: 'Brand not found'
            });
        }

        res.json({
            success: true,
            data: { brand }
        });
    } catch (error) {
        console.error('Get brand error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch brand'
        });
    }
});

module.exports = router;
