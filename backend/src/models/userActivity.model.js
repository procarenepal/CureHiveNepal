const mongoose = require('mongoose');

const userActivitySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false // Optional to support anonymous tracking with sessionId
  },
  sessionId: {
    type: String,
    required: false
  },
  action: {
    type: String,
    required: true,
    enum: ['VIEW_PRODUCT', 'ADD_TO_CART', 'SEARCH', 'PAGE_VIEW', 'CHECKOUT_STARTED']
  },
  targetId: {
    type: mongoose.Schema.Types.ObjectId, // Could be productId or categoryId
    refPath: 'targetModel',
    required: false
  },
  targetModel: {
    type: String,
    enum: ['Product', 'Category'],
    required: false
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed, // flexible for search query, timeSpent, url, etc.
    default: {}
  },
  timestamp: {
    type: Date,
    default: Date.now,
    required: true
  }
});

// Indexes for fast querying in admin panel
userActivitySchema.index({ userId: 1, timestamp: -1 });
userActivitySchema.index({ sessionId: 1, timestamp: -1 });
userActivitySchema.index({ action: 1, timestamp: -1 });

module.exports = mongoose.model('UserActivity', userActivitySchema);
