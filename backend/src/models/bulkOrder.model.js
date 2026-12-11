const mongoose = require('mongoose');

const bulkOrderSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false // Optional to allow guest uploads
  },
  guestContactInfo: {
    type: String, // E.g., email or phone number if they are not logged in
    required: false
  },
  imagePath: {
    type: String,
    required: [true, 'Please provide an image of the order list']
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'rejected'],
    default: 'pending'
  },
  customerNotes: {
    type: String,
    default: ''
  },
  adminNotes: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('BulkOrder', bulkOrderSchema);
