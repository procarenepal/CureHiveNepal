const express = require('express');
const {
  createBulkOrder,
  getBulkOrders,
  getBulkOrder,
  updateBulkOrderStatus
} = require('../controllers/bulkOrder.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const { upload } = require('../controllers/media.controller');

const router = express.Router();

// Allow public uploads (can be changed to protect if only logged-in users can upload)
// Optionally try to parse user if logged in, but not block if not.
const optionalProtect = (req, res, next) => {
  // If we want it completely public without any user attaching, we just skip it.
  // We can just use the standard protect middleware but gracefully handle missing tokens if needed.
  // For now, we will leave it fully public for the upload, and attach guest info from the body.
  next();
};

router.post('/', upload.single('image'), createBulkOrder);

// Admin routes
router.use(protect);
router.use(authorize('admin'));

router.route('/')
  .get(getBulkOrders);

router.route('/:id')
  .get(getBulkOrder);

router.route('/:id/status')
  .put(updateBulkOrderStatus);

module.exports = router;
