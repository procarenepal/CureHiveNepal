const webpush = require('web-push');
const PushSubscription = require('../models/pushSubscription.model');
const PushLog = require('../models/pushLog.model');
const User = require('../models/user.model');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

// Configure web-push with VAPID details
if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(
    'mailto:admin@curehivenepal.com',
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
} else {
  console.warn('VAPID keys not found in environment variables. Push notifications will not work.');
}

// ---------------------------------------------------------------------------
// Helper: send a push payload to a batch of subscriptions concurrently.
// Returns { successCount, errorCount, expiredEndpoints[] }
// ---------------------------------------------------------------------------
const BATCH_SIZE = 50; // max concurrent sends per batch

async function sendBatch(subscriptions, payload) {
  let successCount = 0;
  let errorCount = 0;
  const expiredSubscriptions = [];

  // Process in chunks of BATCH_SIZE to avoid flooding the push service
  for (let i = 0; i < subscriptions.length; i += BATCH_SIZE) {
    const chunk = subscriptions.slice(i, i + BATCH_SIZE);

    const results = await Promise.allSettled(
      chunk.map(sub => webpush.sendNotification(sub, payload))
    );

    for (let j = 0; j < results.length; j++) {
      const result = results[j];
      const sub = chunk[j];

      if (result.status === 'fulfilled') {
        successCount++;
        // Fire-and-forget lastUsed update — don't block the batch
        sub.updateLastUsed().catch(() => {});
      } else {
        errorCount++;
        console.error('Push send error:', result.reason?.message || result.reason);

        // HTTP 410 = subscription expired/revoked by browser — deactivate it
        if (result.reason?.statusCode === 410) {
          expiredSubscriptions.push(sub);
        }
      }
    }
  }

  // Deactivate all expired subscriptions (bulk, async)
  if (expiredSubscriptions.length > 0) {
    Promise.allSettled(
      expiredSubscriptions.map(sub => sub.deactivate())
    ).catch(() => {});
  }

  return { successCount, errorCount };
}

// ---------------------------------------------------------------------------
// Derive a log status string from send results
// ---------------------------------------------------------------------------
function deriveStatus(successCount, errorCount, totalTargeted) {
  if (totalTargeted === 0) return 'no_subscribers';
  if (errorCount === 0) return 'sent';
  if (successCount === 0) return 'failed';
  return 'partial';
}

// ---------------------------------------------------------------------------
// POST /api/push/subscribe
// ---------------------------------------------------------------------------
const subscribeToPush = asyncHandler(async (req, res) => {
  const { subscription, userAgent, deviceInfo } = req.body;
  const userId = req.user._id;

  if (!subscription || !subscription.endpoint) {
    throw new ApiError(400, 'Invalid subscription data');
  }

  try {
    const existingSubscription = await PushSubscription.findOne({
      userId,
      endpoint: subscription.endpoint
    });

    if (existingSubscription) {
      existingSubscription.keys = subscription.keys;
      existingSubscription.userAgent = userAgent || '';
      existingSubscription.deviceInfo = deviceInfo || '';
      existingSubscription.isActive = true;
      existingSubscription.lastUsed = new Date();
      await existingSubscription.save();

      return res.status(200).json(
        new ApiResponse(200, { message: 'Subscription updated successfully' })
      );
    }

    const pushSubscription = new PushSubscription({
      userId,
      endpoint: subscription.endpoint,
      keys: subscription.keys,
      userAgent: userAgent || '',
      deviceInfo: deviceInfo || '',
      isActive: true,
      lastUsed: new Date()
    });

    await pushSubscription.save();

    res.status(201).json(
      new ApiResponse(201, { message: 'Successfully subscribed to push notifications' })
    );
  } catch (error) {
    console.error('Push subscription error:', error);
    throw new ApiError(500, 'Failed to save push subscription');
  }
});

// ---------------------------------------------------------------------------
// POST /api/push/unsubscribe
// ---------------------------------------------------------------------------
const unsubscribeFromPush = asyncHandler(async (req, res) => {
  const { endpoint } = req.body;
  const userId = req.user._id;

  if (!endpoint) {
    throw new ApiError(400, 'Endpoint is required');
  }

  try {
    const subscription = await PushSubscription.findOne({ userId, endpoint });

    if (!subscription) {
      throw new ApiError(404, 'Subscription not found');
    }

    await subscription.deactivate();

    res.status(200).json(
      new ApiResponse(200, { message: 'Successfully unsubscribed from push notifications' })
    );
  } catch (error) {
    console.error('Push unsubscription error:', error);
    throw new ApiError(500, 'Failed to unsubscribe from push notifications');
  }
});

// ---------------------------------------------------------------------------
// POST /api/push/send/user  (admin only)
// ---------------------------------------------------------------------------
const sendPushToUser = asyncHandler(async (req, res) => {
  const { userId, title, message, data, icon, url } = req.body;

  if (!userId || !title || !message) {
    throw new ApiError(400, 'User ID, title, and message are required');
  }

  if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) {
    throw new ApiError(500, 'VAPID keys not configured. Push notifications are not available.');
  }

  const subscriptions = await PushSubscription.getActiveSubscriptions(userId);

  // --- No subscriptions: log it, return 200 (consistent API) ---
  if (subscriptions.length === 0) {
    await PushLog.create({
      title,
      message,
      icon: icon || '',
      url: url || '/',
      target: 'user',
      targetUserId: userId,
      sentBy: req.user._id,
      successCount: 0,
      errorCount: 0,
      totalTargeted: 0,
      status: 'no_subscribers'
    });

    return res.status(200).json(
      new ApiResponse(200, {
        message: 'User has no active push subscriptions',
        successCount: 0,
        errorCount: 0,
        hasSubscriptions: false
      })
    );
  }

  const payload = JSON.stringify({
    title,
    message,
    icon: icon || '/favicon.png',
    url: url || '/',
    data: data || {}
  });

  const { successCount, errorCount } = await sendBatch(subscriptions, payload);

  // Persist the log entry
  await PushLog.create({
    title,
    message,
    icon: icon || '',
    url: url || '/',
    target: 'user',
    targetUserId: userId,
    sentBy: req.user._id,
    successCount,
    errorCount,
    totalTargeted: subscriptions.length,
    status: deriveStatus(successCount, errorCount, subscriptions.length)
  });

  res.status(200).json(
    new ApiResponse(200, {
      message: `Push notification sent to ${successCount} device(s)`,
      successCount,
      errorCount,
      hasSubscriptions: true
    })
  );
});

// ---------------------------------------------------------------------------
// POST /api/push/send/all  (admin only)
// ---------------------------------------------------------------------------
const sendPushToAll = asyncHandler(async (req, res) => {
  const { title, message, data, icon, url } = req.body;

  if (!title || !message) {
    throw new ApiError(400, 'Title and message are required');
  }

  if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) {
    throw new ApiError(500, 'VAPID keys not configured. Push notifications are not available.');
  }

  const subscriptions = await PushSubscription.getAllActiveSubscriptions();

  // --- No subscriptions: return 200 (consistent, not 404) ---
  if (subscriptions.length === 0) {
    await PushLog.create({
      title,
      message,
      icon: icon || '',
      url: url || '/',
      target: 'all',
      sentBy: req.user._id,
      successCount: 0,
      errorCount: 0,
      totalTargeted: 0,
      status: 'no_subscribers'
    });

    return res.status(200).json(
      new ApiResponse(200, {
        message: 'No active push subscriptions found',
        successCount: 0,
        errorCount: 0,
        totalSubscribers: 0
      })
    );
  }

  const payload = JSON.stringify({
    title,
    message,
    icon: icon || '/favicon.png',
    url: url || '/',
    data: data || {}
  });

  const { successCount, errorCount } = await sendBatch(subscriptions, payload);

  // Persist the log entry
  await PushLog.create({
    title,
    message,
    icon: icon || '',
    url: url || '/',
    target: 'all',
    sentBy: req.user._id,
    successCount,
    errorCount,
    totalTargeted: subscriptions.length,
    status: deriveStatus(successCount, errorCount, subscriptions.length)
  });

  res.status(200).json(
    new ApiResponse(200, {
      message: `Push notification sent to ${successCount} of ${subscriptions.length} subscriber(s)`,
      successCount,
      errorCount,
      totalSubscribers: subscriptions.length
    })
  );
});

// ---------------------------------------------------------------------------
// GET /api/push/status  (authenticated user)
// ---------------------------------------------------------------------------
const getUserSubscriptionStatus = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  try {
    const subscriptions = await PushSubscription.find({ userId }).sort({ createdAt: -1 });

    const subscriptionData = subscriptions.map(sub => ({
      id: sub._id,
      endpoint: sub.endpoint,
      isActive: sub.isActive,
      status: sub.status,
      deviceInfo: sub.deviceInfo,
      userAgent: sub.userAgent,
      lastUsed: sub.lastUsed,
      createdAt: sub.createdAt
    }));

    res.status(200).json(
      new ApiResponse(200, {
        subscriptions: subscriptionData,
        totalSubscriptions: subscriptions.length,
        activeSubscriptions: subscriptions.filter(s => s.isActive).length
      })
    );
  } catch (error) {
    console.error('Get subscription status error:', error);
    throw new ApiError(500, 'Failed to get subscription status');
  }
});

// ---------------------------------------------------------------------------
// GET /api/push/subscribers/count  (admin only)
// ---------------------------------------------------------------------------
const getSubscribersCount = asyncHandler(async (req, res) => {
  try {
    const totalSubscriptions = await PushSubscription.countDocuments();
    const activeSubscriptions = await PushSubscription.countDocuments({ isActive: true });
    const uniqueUsers = await PushSubscription.distinct('userId', { isActive: true });

    res.status(200).json(
      new ApiResponse(200, {
        totalSubscriptions,
        activeSubscriptions,
        uniqueSubscribers: uniqueUsers.length
      })
    );
  } catch (error) {
    console.error('Get subscribers count error:', error);
    throw new ApiError(500, 'Failed to get subscribers count');
  }
});

// ---------------------------------------------------------------------------
// GET /api/push/subscribers  (admin only)
// ---------------------------------------------------------------------------
const getAllSubscribers = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const skip = (page - 1) * limit;

  try {
    const subscriptions = await PushSubscription.find({ isActive: true })
      .populate('userId', 'name email role')
      .sort({ lastUsed: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await PushSubscription.countDocuments({ isActive: true });

    res.status(200).json(
      new ApiResponse(200, {
        subscriptions,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      })
    );
  } catch (error) {
    console.error('Get all subscribers error:', error);
    throw new ApiError(500, 'Failed to get subscribers');
  }
});

// ---------------------------------------------------------------------------
// GET /api/push/subscribers/search?q=  (admin only)
// Server-side user search for specific-user targeting
// ---------------------------------------------------------------------------
const searchSubscribedUsers = asyncHandler(async (req, res) => {
  const { q = '' } = req.query;

  if (!q.trim()) {
    return res.status(200).json(new ApiResponse(200, { users: [] }));
  }

  try {
    // Find users matching the search query
    const users = await User.find({
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } }
      ],
      status: 'active'
    })
      .select('_id name email')
      .limit(15)
      .lean();

    res.status(200).json(new ApiResponse(200, { users }));
  } catch (error) {
    console.error('Search subscribed users error:', error);
    throw new ApiError(500, 'Failed to search users');
  }
});

// ---------------------------------------------------------------------------
// GET /api/push/history  (admin only)
// Paginated push notification send history
// ---------------------------------------------------------------------------
const getNotificationHistory = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const skip = (page - 1) * parseInt(limit);

  try {
    const [logs, total] = await Promise.all([
      PushLog.find()
        .populate('sentBy', 'name email')
        .populate('targetUserId', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      PushLog.countDocuments()
    ]);

    res.status(200).json(
      new ApiResponse(200, {
        logs,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      })
    );
  } catch (error) {
    console.error('Get notification history error:', error);
    throw new ApiError(500, 'Failed to get notification history');
  }
});

module.exports = {
  subscribeToPush,
  unsubscribeFromPush,
  sendPushToUser,
  sendPushToAll,
  getUserSubscriptionStatus,
  getSubscribersCount,
  getAllSubscribers,
  searchSubscribedUsers,
  getNotificationHistory
};
