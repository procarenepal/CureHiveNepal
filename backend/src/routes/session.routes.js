const express = require('express');
const {
  createSession,
  updateLastActive,
  endSession,
  getActiveSessions,
  getSessionStats,
  getUserSessions,
  getSessionHistory,
  cleanupInactiveSessions
} = require('../controllers/session.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

// Public routes (for authenticated users)
router.post('/', protect, createSession);
router.patch('/:sessionId/activity', protect, updateLastActive);
router.patch('/:sessionId/end', protect, endSession);

// Admin routes
router.get('/active', protect, authorize('admin'), getActiveSessions);
router.get('/stats', protect, authorize('admin'), getSessionStats);
router.get('/user/:userId', protect, authorize('admin'), getUserSessions);
router.get('/history', protect, authorize('admin'), getSessionHistory);
router.post('/cleanup', protect, authorize('admin'), cleanupInactiveSessions);

module.exports = router;
