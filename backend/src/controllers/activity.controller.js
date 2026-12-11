const asyncHandler = require('../utils/asyncHandler');
const UserActivity = require('../models/userActivity.model');

// @desc    Track user activity
// @route   POST /api/activity/track
// @access  Public (can handle logged in or guest users)
exports.trackActivity = asyncHandler(async (req, res, next) => {
  const { action, targetId, targetModel, metadata, sessionId } = req.body;
  const userId = req.user ? req.user.id : null;

  const activity = await UserActivity.create({
    userId,
    sessionId,
    action,
    targetId,
    targetModel,
    metadata
  });

  res.status(201).json({
    success: true,
    data: activity
  });
});

// @desc    Get user activity logs
// @route   GET /api/activity/user/:userId
// @access  Private/Admin
exports.getUserActivity = asyncHandler(async (req, res, next) => {
  const activities = await UserActivity.find({ userId: req.params.userId })
    .populate('targetId', 'name title images regularPrice salePrice slug') // Populate comprehensive info for Product/Category
    .sort({ timestamp: -1 })
    .limit(100);

  res.status(200).json({
    success: true,
    count: activities.length,
    data: activities
  });
});
