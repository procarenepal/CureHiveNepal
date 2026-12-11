const express = require('express');
const router = express.Router();
const nearExpiryController = require('../controllers/nearExpiry.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

// Public routes
router.get('/near-expiry/active', nearExpiryController.getActiveNearExpiry);

// Admin routes
router.patch('/:id/near-expiry', protect, authorize('admin'), nearExpiryController.updateProductNearExpiry);
router.delete('/:id/near-expiry', protect, authorize('admin'), nearExpiryController.removeProductNearExpiry);
router.get('/near-expiry/search', protect, authorize('admin'), nearExpiryController.searchProductsForNearExpiry);

module.exports = router;
