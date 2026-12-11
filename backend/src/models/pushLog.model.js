const mongoose = require('mongoose');

const pushLogSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  message: {
    type: String,
    required: true,
    trim: true
  },
  icon: {
    type: String,
    trim: true,
    default: ''
  },
  url: {
    type: String,
    trim: true,
    default: '/'
  },
  // 'all' = broadcast, 'user' = targeted to a specific user
  target: {
    type: String,
    enum: ['all', 'user'],
    required: true
  },
  // Only populated when target === 'user'
  targetUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  // The admin who triggered the send
  sentBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  successCount: {
    type: Number,
    default: 0
  },
  errorCount: {
    type: Number,
    default: 0
  },
  totalTargeted: {
    type: Number,
    default: 0
  },
  // 'sent'    → all targeted devices received it
  // 'partial' → some devices failed
  // 'failed'  → all devices failed
  // 'no_subscribers' → user had no active subscriptions
  status: {
    type: String,
    enum: ['sent', 'partial', 'failed', 'no_subscribers'],
    default: 'sent'
  }
}, {
  timestamps: true
});

// Index for efficient pagination (most recent first)
pushLogSchema.index({ createdAt: -1 });
pushLogSchema.index({ sentBy: 1, createdAt: -1 });

const PushLog = mongoose.model('PushLog', pushLogSchema);
module.exports = PushLog;
