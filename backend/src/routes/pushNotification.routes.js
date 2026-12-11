const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth.middleware');
const {
  subscribeToPush,
  unsubscribeFromPush,
  sendPushToUser,
  sendPushToAll,
  getUserSubscriptionStatus,
  getSubscribersCount,
  getAllSubscribers,
  searchSubscribedUsers,
  getNotificationHistory
} = require('../controllers/pushNotification.controller');

// Apply authentication middleware to all routes
router.use(protect);

// User routes (any authenticated user)
router.post('/subscribe', subscribeToPush);
router.post('/unsubscribe', unsubscribeFromPush);
router.get('/status', getUserSubscriptionStatus);

// Admin-only routes
router.use(authorize('admin'));

router.post('/send/user', sendPushToUser);
router.post('/send/all', sendPushToAll);
router.get('/subscribers/count', getSubscribersCount);
router.get('/subscribers/search', searchSubscribedUsers);
router.get('/subscribers', getAllSubscribers);
router.get('/history', getNotificationHistory);

module.exports = router;
