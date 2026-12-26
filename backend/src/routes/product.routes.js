/**
 * Product Routes - MVP
 *
 * Public product endpoints
 *
 * GET /products            - Buyer, Admin
 * GET /products/:productId - Buyer, Admin
 */

const express = require('express');
const { cacheResponse } = require('../middleware/cache.middleware');
const router = express.Router();

const ProductController = require('../controllers/product.controller');
const { productValidation } = require('../middleware/validation.middleware');

const productListCache = cacheResponse({
  namespace: 'products',
  ttl: 60,
  cacheControl: 'public, max-age=30, s-maxage=60, stale-while-revalidate=300',
});
const productItemCache = cacheResponse({
  namespace: 'products',
  ttl: 180,
  cacheControl: 'public, max-age=60, s-maxage=180, stale-while-revalidate=600',
});

/**
 * @route   GET /api/v1/products
 * @desc    List products with filters
 * @access  Buyer, Admin
 * @query   page, limit, categoryId, search, sortBy, sortOrder
 */
router.get(
  '/',
  productValidation.getProducts,
  productListCache,
  ProductController.getProducts
);

/**
 * @route   GET /api/v1/products/:productId
 * @desc    Get single product by ID
 * @access  Buyer, Admin
 */
router.get(
  '/:productId',
  productValidation.getProductById,
  productItemCache,
  ProductController.getProductById
);

module.exports = router;
