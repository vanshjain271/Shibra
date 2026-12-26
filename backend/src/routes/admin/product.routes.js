/**
 * Admin Product Routes - MVP
 * 
 * Admin-only product endpoints
 * 
 * POST   /admin/products              - Create product
 * PUT    /admin/products/:productId   - Update product
 * DELETE /admin/products/:productId   - Delete product
 * 
 * Variants are handled inline via create/update only
 */

const express = require('express');
const router = express.Router();

const AdminProductController = require('../../controllers/admin-product.controller');
const { adminOnly } = require('../../middleware/auth.middleware');
const { productValidation } = require('../../middleware/validation.middleware');
const { handleMultipleUpload } = require('../../middleware/upload.middleware');
const { cacheResponse, clearOnSuccess } = require('../../middleware/cache.middleware');

const adminProductsCache = cacheResponse({ namespace: 'admin:products', ttl: 45, cacheControl: 'private, no-store' });
const invalidateProducts = clearOnSuccess('products', 'admin:products', 'admin:dashboard', 'admin:analytics');

/**
 * @route   GET /api/v1/admin/products
 * @desc    Get all products (admin view)
 * @access  Admin
 */
router.get(
  '/',
  adminOnly,
  adminProductsCache,
  AdminProductController.getProducts
);

/**
 * @route   POST /api/v1/admin/products
 * @desc    Create new product (with optional variants inline)
 * @access  Admin
 */
router.post(
  '/',
  adminOnly,
  invalidateProducts,
  handleMultipleUpload,
  productValidation.createProduct,
  AdminProductController.createProduct
);

/**
 * @route   PUT /api/v1/admin/products/:productId
 * @desc    Update product (with optional variants inline)
 * @access  Admin
 */
router.put(
  '/:productId',
  adminOnly,
  invalidateProducts,
  handleMultipleUpload,
  productValidation.updateProduct,
  AdminProductController.updateProduct
);

/**
 * @route   DELETE /api/v1/admin/products/:productId
 * @desc    Delete product
 * @access  Admin
 */
router.delete(
  '/:productId',
  adminOnly,
  invalidateProducts,
  productValidation.deleteProduct,
  AdminProductController.deleteProduct
);

/**
 * @route   GET /api/v1/admin/products/low-stock
 * @desc    Get products with stock below threshold
 * @access  Admin
 */
router.get(
  '/low-stock',
  adminOnly,
  adminProductsCache,
  AdminProductController.getLowStockProducts
);

/**
 * @route   POST /api/v1/admin/products/import
 * @desc    Bulk import products from CSV
 * @access  Admin
 */
router.post(
  '/import',
  adminOnly,
  invalidateProducts,
  AdminProductController.importProducts
);

/**
 * @route   GET /api/v1/admin/products/import/template
 * @desc    Download CSV import template
 * @access  Admin
 */
router.get(
  '/import/template',
  adminOnly,
  AdminProductController.getImportTemplate
);

/**
 * @route   POST /api/v1/admin/products/:productId/duplicate
 * @desc    Duplicate/clone a product for quick editing
 * @access  Admin
 */
router.post(
  '/:productId/duplicate',
  adminOnly,
  invalidateProducts,
  AdminProductController.duplicateProduct
);

module.exports = router;
