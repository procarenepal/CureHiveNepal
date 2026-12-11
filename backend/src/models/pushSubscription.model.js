const mongoose = require('mongoose');

const pushSubscriptionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  endpoint: {
    type: String,
    required: true
  },
  keys: {
    p256dh: {
      type: String,
      required: true
    },
    auth: {
      type: String,
      required: true
    }
  },
  userAgent: {
    type: String,
    default: ''
  },
  deviceInfo: {
    type: String,
    default: ''
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastUsed: {
    type: Date,
    default: Date.now
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Compound index for efficient queries
pushSubscriptionSchema.index({ userId: 1, endpoint: 1 }, { unique: true });
pushSubscriptionSchema.index({ isActive: 1, lastUsed: -1 });

// Virtual for subscription status
pushSubscriptionSchema.virtual('status').get(function() {
  if (!this.isActive) return 'inactive';
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  return this.lastUsed < thirtyDaysAgo ? 'stale' : 'active';
});

// Ensure virtual fields are serialized
pushSubscriptionSchema.set('toJSON', { virtuals: true });
pushSubscriptionSchema.set('toObject', { virtuals: true });

// Static method to get active subscriptions for a user
pushSubscriptionSchema.statics.getActiveSubscriptions = function(userId) {
  return this.find({ userId, isActive: true });
};

// Static method to get all active subscriptions
pushSubscriptionSchema.statics.getAllActiveSubscriptions = function() {
  return this.find({ isActive: true }).populate('userId', 'name email');
};

// Instance method to deactivate subscription
pushSubscriptionSchema.methods.deactivate = function() {
  this.isActive = false;
  return this.save();
};

// Instance method to update last used
pushSubscriptionSchema.methods.updateLastUsed = function() {
  this.lastUsed = new Date();
  return this.save();
};

const PushSubscription = mongoose.model('PushSubscription', pushSubscriptionSchema);

module.exports = PushSubscription;
