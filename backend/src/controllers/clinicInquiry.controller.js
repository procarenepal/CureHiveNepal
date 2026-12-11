const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ClinicInquiry = require('../models/clinicInquiry.model');

// @desc    Create a new clinic inquiry
// @route   POST /api/clinic-inquiries
// @access  Public
exports.createInquiry = asyncHandler(async (req, res, next) => {
  const { name, phone, clinicType, preferredTime, packageId } = req.body;

  // Build inquiry object
  const inquiryData = {
    name,
    phone,
    clinicType,
    preferredTime
  };

  if (packageId) {
    inquiryData.package = packageId;
  }

  const inquiry = await ClinicInquiry.create(inquiryData);

  res.status(201).json({
    success: true,
    data: inquiry
  });
});

// @desc    Get all clinic inquiries
// @route   GET /api/clinic-inquiries
// @access  Private/Admin
exports.getInquiries = asyncHandler(async (req, res, next) => {
  const inquiries = await ClinicInquiry.find()
    .populate('package', 'name price image')
    .sort('-createdAt');

  res.status(200).json({
    success: true,
    count: inquiries.length,
    data: inquiries
  });
});

// @desc    Update an inquiry status/notes
// @route   PUT /api/clinic-inquiries/:id
// @access  Private/Admin
exports.updateInquiry = asyncHandler(async (req, res, next) => {
  const { status, notes } = req.body;

  let inquiry = await ClinicInquiry.findById(req.params.id);

  if (!inquiry) {
    return next(
      new ApiError(404, `Inquiry not found with id of ${req.params.id}`)
    );
  }

  inquiry = await ClinicInquiry.findByIdAndUpdate(
    req.params.id,
    { status, notes },
    {
      new: true,
      runValidators: true
    }
  ).populate('package', 'name price image');

  res.status(200).json({
    success: true,
    data: inquiry
  });
});

// @desc    Delete an inquiry
// @route   DELETE /api/clinic-inquiries/:id
// @access  Private/Admin
exports.deleteInquiry = asyncHandler(async (req, res, next) => {
  const inquiry = await ClinicInquiry.findById(req.params.id);

  if (!inquiry) {
    return next(
      new ApiError(404, `Inquiry not found with id of ${req.params.id}`)
    );
  }

  await inquiry.deleteOne();

  res.status(200).json({
    success: true,
    data: {}
  });
});
