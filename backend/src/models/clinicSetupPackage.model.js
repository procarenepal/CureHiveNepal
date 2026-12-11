const mongoose = require('mongoose');

const packageDocumentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true,
    default: ''
  },
  url: {
    type: String,
    required: true
  },
  type: {
    type: String,
    default: ''
  }
}, { _id: false });

const packageSpecificationSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true,
    trim: true
  },
  value: {
    type: String,
    required: true,
    trim: true
  }
}, { _id: false });

const clinicSetupPackageSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Package name is required'],
    trim: true,
    maxlength: [100, 'Name cannot be more than 100 characters']
  },
  type: {
    type: String,
    required: [true, 'Package type is required'],
    trim: true,
    maxlength: [50, 'Type cannot be more than 50 characters']
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative']
  },
  priceNote: {
    type: String,
    trim: true,
    default: ''
  },
  discountPercent: {
    type: Number,
    min: [0, 'Discount cannot be negative'],
    max: [100, 'Discount cannot be more than 100'],
    default: 0
  },
  description: {
    type: String,
    trim: true,
    maxlength: [1000, 'Description cannot be more than 1000 characters']
  },
  features: {
    type: [String],
    default: []
  },
  specifications: {
    type: [packageSpecificationSchema],
    default: []
  },
  image: {
    type: String,
    default: ''
  },
  documents: {
    type: [packageDocumentSchema],
    default: []
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active'
  },
  order: {
    type: Number,
    default: 0
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

clinicSetupPackageSchema.index({ status: 1 });
clinicSetupPackageSchema.index({ type: 1 });

module.exports = mongoose.model('ClinicSetupPackage', clinicSetupPackageSchema);
