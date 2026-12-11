const mongoose = require('mongoose');

const clinicInquirySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a name'],
      trim: true,
      maxlength: [100, 'Name cannot be more than 100 characters']
    },
    phone: {
      type: String,
      required: [true, 'Please add a phone number'],
      maxlength: [20, 'Phone number cannot be longer than 20 characters']
    },
    clinicType: {
      type: String,
      trim: true
    },
    preferredTime: {
      type: String,
      enum: ['morning', 'afternoon', 'evening'],
      default: 'morning'
    },
    package: {
      type: mongoose.Schema.ObjectId,
      ref: 'ClinicSetupPackage',
      required: false
    },
    status: {
      type: String,
      enum: ['pending', 'contacted', 'resolved'],
      default: 'pending'
    },
    notes: {
      type: String,
      maxlength: [1000, 'Notes cannot be more than 1000 characters']
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('ClinicInquiry', clinicInquirySchema);
