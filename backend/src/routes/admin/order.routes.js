/**
 * Admin Order Routes - MVP (Razorpay Integrated)
 */

const express = require('express');
const router = express.Router();
const AdminOrderController = require('../../controllers/admin-order.controller');
const auth = require('../../middleware/auth.middleware');
const { cacheResponse, clearOnSuccess } = require('../../middleware/cache.middleware');

const adminOrdersCache = cacheResponse({ namespace: 'admin:orders', ttl: 20, cacheControl: 'private, no-store' });
const invalidateOrders = clearOnSuccess('admin:orders', 'admin:dashboard', 'admin:analytics', 'admin:customers');

// Admin only routes
router.get('/', auth.adminOnly, adminOrdersCache, AdminOrderController.getOrders);

// Bulk actions (MUST be before :orderId routes to avoid collision)
router.post('/bulk-status', auth.adminOnly, invalidateOrders, AdminOrderController.bulkStatusUpdate);

router.get('/:orderId', auth.adminOnly, AdminOrderController.getOrderById);

// Order management
router.put('/:orderId/edit', auth.adminOnly, invalidateOrders, AdminOrderController.editOrder);
router.post('/:orderId/confirm', auth.adminOnly, invalidateOrders, AdminOrderController.confirmOrder);
router.post('/:orderId/cod-collected', auth.adminOnly, invalidateOrders, AdminOrderController.markCodCollected);
router.put('/:orderId/status', auth.adminOnly, invalidateOrders, AdminOrderController.updateOrderStatus);
router.post('/:orderId/cancel', auth.adminOnly, invalidateOrders, AdminOrderController.cancelOrder);
router.delete('/:orderId', auth.adminOnly, invalidateOrders, AdminOrderController.deleteOrder);

// Packing slip & Invoice
router.get('/:orderId/packing-slip', auth.adminOnly, AdminOrderController.generatePackingSlip);
router.get('/:orderId/invoice-pdf', auth.adminOnly, AdminOrderController.generateInvoicePDFDirect);

module.exports = router;