const ClinicSetupPackage = require('../models/clinicSetupPackage.model');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const catchAsync = require('../utils/catchAsync');

// @desc    Get active clinic setup packages (public)
// @route   GET /api/clinic-setup-packages
// @access  Public
exports.getPackagesPublic = catchAsync(async (req, res) => {
  const { type } = req.query;

  const query = { status: 'active' };
  if (type && type !== 'all') {
    query.type = type;
  }

  const packages = await ClinicSetupPackage.find(query).sort({ order: 1, price: 1 });

  res.status(200).json(new ApiResponse(200, packages, 'Clinic setup packages retrieved successfully'));
});

// @desc    Get a single active clinic setup package (public)
// @route   GET /api/clinic-setup-packages/:id
// @access  Public
exports.getPackageByIdPublic = catchAsync(async (req, res) => {
  const clinicSetupPackage = await ClinicSetupPackage.findOne({
    _id: req.params.id,
    status: 'active'
  });

  if (!clinicSetupPackage) {
    throw new ApiError(404, 'Package not found');
  }

  res.status(200).json(new ApiResponse(200, clinicSetupPackage, 'Clinic setup package retrieved successfully'));
});

// @desc    Get all clinic setup packages (admin)
// @route   GET /api/clinic-setup-packages/admin/list
// @access  Private/Admin
exports.getPackagesAdmin = catchAsync(async (req, res) => {
  const packages = await ClinicSetupPackage.find().sort({ order: 1, createdAt: -1 });

  res.status(200).json(new ApiResponse(200, packages, 'Clinic setup packages retrieved successfully'));
});

// @desc    Create a clinic setup package
// @route   POST /api/clinic-setup-packages
// @access  Private/Admin
exports.createPackage = catchAsync(async (req, res) => {
  const { name, type, price, priceNote, discountPercent, description, features, specifications, image, documents, isFeatured, status, order } = req.body;

  const payload = {
    name,
    type,
    price,
    priceNote: priceNote || '',
    discountPercent: discountPercent || 0,
    description: description || '',
    features: Array.isArray(features) ? features.filter(Boolean) : [],
    specifications: Array.isArray(specifications)
      ? specifications.filter((spec) => spec?.key?.trim() && spec?.value?.trim())
      : [],
    image: image || '',
    documents: Array.isArray(documents) ? documents : [],
    isFeatured: !!isFeatured,
    status: status || 'active',
    order: order || 0
  };
  if (req.user?._id) payload.createdBy = req.user._id;

  const clinicSetupPackage = await ClinicSetupPackage.create(payload);

  res.status(201).json(new ApiResponse(201, clinicSetupPackage, 'Package created successfully'));
});

// @desc    Update a clinic setup package
// @route   PUT /api/clinic-setup-packages/:id
// @access  Private/Admin
exports.updatePackage = catchAsync(async (req, res) => {
  const { name, type, price, priceNote, discountPercent, description, features, specifications, image, documents, isFeatured, status, order } = req.body;

  const clinicSetupPackage = await ClinicSetupPackage.findById(req.params.id);

  if (!clinicSetupPackage) {
    throw new ApiError(404, 'Package not found');
  }

  if (name !== undefined) clinicSetupPackage.name = name;
  if (type !== undefined) clinicSetupPackage.type = type;
  if (price !== undefined) clinicSetupPackage.price = price;
  if (priceNote !== undefined) clinicSetupPackage.priceNote = priceNote;
  if (discountPercent !== undefined) clinicSetupPackage.discountPercent = discountPercent;
  if (description !== undefined) clinicSetupPackage.description = description;
  if (features !== undefined) clinicSetupPackage.features = Array.isArray(features) ? features.filter(Boolean) : [];
  if (specifications !== undefined) {
    clinicSetupPackage.specifications = Array.isArray(specifications)
      ? specifications.filter((spec) => spec?.key?.trim() && spec?.value?.trim())
      : [];
  }
  if (image !== undefined) clinicSetupPackage.image = image;
  if (documents !== undefined) clinicSetupPackage.documents = Array.isArray(documents) ? documents : [];
  if (isFeatured !== undefined) clinicSetupPackage.isFeatured = isFeatured;
  if (status !== undefined) clinicSetupPackage.status = status;
  if (order !== undefined) clinicSetupPackage.order = order;

  await clinicSetupPackage.save();

  res.status(200).json(new ApiResponse(200, clinicSetupPackage, 'Package updated successfully'));
});

// @desc    Delete a clinic setup package
// @route   DELETE /api/clinic-setup-packages/:id
// @access  Private/Admin
exports.deletePackage = catchAsync(async (req, res) => {
  const clinicSetupPackage = await ClinicSetupPackage.findById(req.params.id);

  if (!clinicSetupPackage) {
    throw new ApiError(404, 'Package not found');
  }

  await clinicSetupPackage.deleteOne();

  res.status(200).json(new ApiResponse(200, {}, 'Package deleted successfully'));
});
