const UserSession = require('../models/userSession.model');

// Middleware to track user activity
const activityTracker = async (req, res, next) => {
  // Only track activity for regular users
  if (req.user && req.user.role === 'user') {
    try {
      // Find the most recent active session for this user
      const activeSession = await UserSession.findOne({
        userId: req.user._id,
        isActive: true
      }).sort({ loginTime: -1 });

      if (activeSession) {
        // Update lastActive timestamp
        activeSession.lastActive = new Date();
        await activeSession.save();
      }
    } catch (error) {
      // Don't fail the request if activity tracking fails
      console.error('Activity tracking error:', error);
    }
  }
  
  next();
};

module.exports = activityTracker;
