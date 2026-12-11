const UserSession = require('../models/userSession.model');
const User = require('../models/user.model');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const catchAsync = require('../utils/catchAsync');

// @desc    Create a new session
// @route   POST /api/sessions
// @access  Private
exports.createSession = catchAsync(async (req, res) => {
  const { userId } = req.body;

  // End any existing active sessions for this user (aggregation-pipeline update
  // so each session's duration is computed from its own loginTime, not a shared 0)
  await UserSession.updateMany(
    { userId, isActive: true },
    [
      {
        $set: {
          isActive: false,
          logoutTime: '$$NOW',
          sessionDuration: { $subtract: ['$$NOW', '$loginTime'] }
        }
      }
    ]
  );

  // Create new session
  const session = await UserSession.create({
    userId,
    loginTime: new Date(),
    lastActive: new Date(),
    isActive: true
  });

  res.status(201).json(
    new ApiResponse(201, session, 'Session created successfully')
  );
});

// @desc    Update last active timestamp
// @route   PATCH /api/sessions/:sessionId/activity
// @access  Private
exports.updateLastActive = catchAsync(async (req, res) => {
  const { sessionId } = req.params;

  const session = await UserSession.findByIdAndUpdate(
    sessionId,
    { lastActive: new Date() },
    { new: true }
  );

  if (!session) {
    throw new ApiError(404, 'Session not found');
  }

  res.status(200).json(
    new ApiResponse(200, session, 'Activity updated successfully')
  );
});

// @desc    End a session
// @route   PATCH /api/sessions/:sessionId/end
// @access  Private
exports.endSession = catchAsync(async (req, res) => {
  const { sessionId } = req.params;

  const session = await UserSession.findById(sessionId);
  if (!session) {
    throw new ApiError(404, 'Session not found');
  }

  const logoutTime = new Date();
  const sessionDuration = logoutTime - session.loginTime;

  session.logoutTime = logoutTime;
  session.sessionDuration = sessionDuration;
  session.isActive = false;
  await session.save();

  res.status(200).json(
    new ApiResponse(200, session, 'Session ended successfully')
  );
});

// @desc    Get active sessions (admin only)
// @route   GET /api/sessions/active
// @access  Private/Admin
exports.getActiveSessions = catchAsync(async (req, res) => {
  // Only count a session "online" if it has heartbeated recently. A session
  // can be stuck at isActive:true (e.g. the server restarted and lost track
  // of the socket) without this, so this guards the UI even before the
  // background cleanup sweep gets to it.
  const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);

  const activeSessions = await UserSession.find({
    isActive: true,
    lastActive: { $gte: fifteenMinutesAgo }
  })
    .populate('userId', 'name email role')
    .sort({ lastActive: -1 });

  res.status(200).json(
    new ApiResponse(200, activeSessions, 'Active sessions retrieved successfully')
  );
});

// @desc    Get session statistics (admin only)
// @route   GET /api/sessions/stats
// @access  Private/Admin
exports.getSessionStats = catchAsync(async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  // Get today's sessions
  const todaySessions = await UserSession.find({
    loginTime: { $gte: today, $lt: tomorrow }
  });

  // Same recency guard as getActiveSessions, so this count always matches
  // exactly who shows up in the "Currently Online Users" list
  const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);

  // Calculate statistics
  const stats = {
    activeUsersNow: await UserSession.countDocuments({
      isActive: true,
      lastActive: { $gte: fifteenMinutesAgo }
    }),
    totalSessionsToday: todaySessions.length,
    averageSessionLengthToday: 0,
    peakConcurrentUsersToday: 0,
    totalUniqueUsersToday: 0
  };

  if (todaySessions.length > 0) {
    // Calculate average session length
    const totalDuration = todaySessions.reduce((sum, session) => {
      const duration = session.sessionDuration || (new Date() - session.loginTime);
      return sum + duration;
    }, 0);
    stats.averageSessionLengthToday = Math.round(totalDuration / todaySessions.length / 1000 / 60); // in minutes

    // Calculate unique users
    const uniqueUsers = new Set(todaySessions.map(session => session.userId.toString()));
    stats.totalUniqueUsersToday = uniqueUsers.size;

    // Calculate peak concurrent users (simplified - would need more complex logic for accurate peak)
    stats.peakConcurrentUsersToday = Math.max(stats.activeUsersNow, uniqueUsers.size);
  }

  res.status(200).json(
    new ApiResponse(200, stats, 'Session statistics retrieved successfully')
  );
});

// @desc    Get user's session history (admin only)
// @route   GET /api/sessions/user/:userId
// @access  Private/Admin
exports.getUserSessions = catchAsync(async (req, res) => {
  const { userId } = req.params;
  const { page = 1, limit = 20 } = req.query;

  const skip = (page - 1) * limit;

  const sessions = await UserSession.find({ userId })
    .sort({ loginTime: -1 })
    .skip(skip)
    .limit(parseInt(limit))
    .populate('userId', 'name email');

  const totalSessions = await UserSession.countDocuments({ userId });

  res.status(200).json(
    new ApiResponse(200, {
      sessions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalSessions,
        pages: Math.ceil(totalSessions / limit)
      }
    }, 'User sessions retrieved successfully')
  );
});

// @desc    Get session history with filters (admin only)
// @route   GET /api/sessions/history
// @access  Private/Admin
exports.getSessionHistory = catchAsync(async (req, res) => {
  const { 
    page = 1, 
    limit = 20, 
    startDate, 
    endDate, 
    userId, 
    minDuration, 
    maxDuration 
  } = req.query;

  // Build query
  const query = {};

  if (startDate || endDate) {
    query.loginTime = {};
    if (startDate) query.loginTime.$gte = new Date(startDate);
    if (endDate) {
      const endDateObj = new Date(endDate);
      endDateObj.setHours(23, 59, 59, 999);
      query.loginTime.$lte = endDateObj;
    }
  }

  if (userId) {
    query.userId = userId;
  }

  if (minDuration || maxDuration) {
    query.sessionDuration = {};
    if (minDuration) query.sessionDuration.$gte = parseInt(minDuration) * 1000; // Convert to milliseconds
    if (maxDuration) query.sessionDuration.$lte = parseInt(maxDuration) * 1000;
  }

  const skip = (page - 1) * limit;

  const sessions = await UserSession.find(query)
    .populate('userId', 'name email role')
    .sort({ loginTime: -1 })
    .skip(skip)
    .limit(parseInt(limit));

  const totalSessions = await UserSession.countDocuments(query);

  res.status(200).json(
    new ApiResponse(200, {
      sessions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalSessions,
        pages: Math.ceil(totalSessions / limit)
      }
    }, 'Session history retrieved successfully')
  );
});

// @desc    Clean up inactive sessions
// @route   POST /api/sessions/cleanup
// @access  Private/Admin
exports.cleanupInactiveSessions = catchAsync(async (req, res) => {
  const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);

  // Close out as of each session's own lastActive (its last known real
  // activity), not "now" — more accurate than charging it for the stale gap,
  // and computed per-document via aggregation pipeline (plain updateMany
  // objects can't reference a document's own fields).
  const result = await UserSession.updateMany(
    {
      isActive: true,
      lastActive: { $lt: fifteenMinutesAgo }
    },
    [
      {
        $set: {
          isActive: false,
          logoutTime: '$lastActive',
          sessionDuration: { $subtract: ['$lastActive', '$loginTime'] }
        }
      }
    ]
  );

  res.status(200).json(
    new ApiResponse(200, { 
      updatedCount: result.modifiedCount 
    }, 'Inactive sessions cleaned up successfully')
  );
});
