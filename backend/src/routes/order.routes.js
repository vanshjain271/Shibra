/**
 * Buyer Order Routes - MVP (Razorpay Integrated)
 */

const express = require('express');
const router = express.Router();
const OrderController = require('../controllers/order.controller');
const auth = require('../middleware/auth.middleware');
const { clearOnSuccess } = require('../middleware/cache.middleware');

const invalidateOrderViews = clearOnSuccess('admin:orders', 'admin:dashboard', 'admin:analytics', 'admin:customers');

// Create order with stock reservation
router.post('/', auth.authenticate, invalidateOrderViews, OrderController.createOrder);

// Payment flow
router.post('/:orderId/initiate-payment', auth.authenticate, invalidateOrderViews, OrderController.initiatePayment);
router.post('/:orderId/verify-payment', auth.authenticate, invalidateOrderViews, OrderController.verifyPayment);
router.post('/:orderId/payment-failed', auth.authenticate, invalidateOrderViews, OrderController.paymentFailed);
router.post('/webhook/razorpay', invalidateOrderViews, OrderController.handleRazorpayWebhook);

// Order management
router.get('/my', auth.authenticate, OrderController.getMyOrders);
router.get('/recently-ordered', auth.authenticate, OrderController.getRecentlyOrderedProducts);
router.get('/:orderId', auth.authenticate, OrderController.getOrderById);
router.post('/:orderId/cancel', auth.authenticate, invalidateOrderViews, OrderController.cancelOrder);

module.exports = router;