const express = require('express');
const {
  createInquiry,
  getInquiries,
  updateInquiry,
  deleteInquiry
} = require('../controllers/clinicInquiry.controller');

const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

// Public route to submit an inquiry
router.post('/', createInquiry);

// Protected admin routes
router.use(protect);
router.use(authorize('admin'));

router
  .route('/')
  .get(getInquiries);

router
  .route('/:id')
  .put(updateInquiry)
  .delete(deleteInquiry);

module.exports = router;
