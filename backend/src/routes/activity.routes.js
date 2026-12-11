const express = require('express');
// Wait, correct require is express
const router = express.Router();

const { trackActivity, getUserActivity } = require('../controllers/activity.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

// Optional auth for tracking: If the user is logged in, token is processed by a custom middleware, 
// or we can just use an optional auth middleware if one exists. For now we use a custom optional one.
const optionalProtect = require('../middleware/optionalAuth.middleware') || protect; // Fallback to protect if not exists, but we should create optionalProtect.

// Create optionalAuth middleware inline if it doesn't exist
const jwt = require('jsonwebtoken');
const User = require('../models/user.model');

const optionalAuth = async (req, res, next) => {
  let token;
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies?.token) {
    token = req.cookies.token;
  }

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id);
    } catch (err) {
      // Don't fail if token is invalid, just proceed as guest
    }
  }
  next();
};

router.post('/track', optionalAuth, trackActivity);
router.get('/user/:userId', protect, authorize('admin', 'super-admin'), getUserActivity);

module.exports = router;
