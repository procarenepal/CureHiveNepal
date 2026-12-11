const Product = require('../models/product.model');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const catchAsync = require('../utils/catchAsync');

// @desc    Update product near expiry
// @route   PATCH /api/products/:id/near-expiry
// @access  Private/Admin
exports.updateProductNearExpiry = catchAsync(async (req, res) => {
  const { nearExpiryDiscountType, nearExpiryDiscountValue, isNearExpiry, expiryDate } = req.body;

  // Validate required fields only when creating a new near expiry (not when toggling)
  if (isNearExpiry && nearExpiryDiscountValue && !nearExpiryDiscountType) {
    throw new ApiError(400, 'Discount type is required when activating near expiry');
  }

  // Validate discount value
  if (nearExpiryDiscountValue && nearExpiryDiscountValue <= 0) {
    throw new ApiError(400, 'Discount value must be greater than 0');
  }

  // Validate percentage discount
  if (nearExpiryDiscountType === 'percentage' && nearExpiryDiscountValue && nearExpiryDiscountValue >= 100) {
    throw new ApiError(400, 'Percentage discount must be less than 100');
  }

  const product = await Product.findById(req.params.id);

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  // Check if product has expiry date or if one is provided
  const finalExpiryDate = expiryDate || product.expiryDate;
  if (isNearExpiry && !finalExpiryDate) {
    throw new ApiError(400, 'Product must have an expiry date to enable near expiry discount');
  }

  // Check if expiry date is in the future
  if (isNearExpiry && finalExpiryDate && new Date(finalExpiryDate) <= new Date()) {
    throw new ApiError(400, 'Product expiry date must be in the future');
  }

  // Update near expiry fields (only update provided fields)
  if (nearExpiryDiscountType !== undefined) {
    product.nearExpiryDiscountType = nearExpiryDiscountType;
  }
  if (nearExpiryDiscountValue !== undefined) {
    product.nearExpiryDiscountValue = nearExpiryDiscountValue;
  }
  if (isNearExpiry !== undefined) {
    product.isNearExpiry = isNearExpiry;
  }
  if (expiryDate !== undefined) {
    product.expiryDate = expiryDate ? new Date(expiryDate) : null;
  }

  await product.save();

  res.status(200).json(
    new ApiResponse(
      200, 
      product, 
      'Product near expiry updated successfully'
    )
  );
});

// @desc    Remove product near expiry
// @route   DELETE /api/products/:id/near-expiry
// @access  Private/Admin
exports.removeProductNearExpiry = catchAsync(async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  // Clear near expiry fields
  product.isNearExpiry = false;
  product.nearExpiryDiscountType = 'percentage';
  product.nearExpiryDiscountValue = null;

  await product.save();

  res.status(200).json(
    new ApiResponse(
      200, 
      product, 
      'Product near expiry removed successfully'
    )
  );
});

// @desc    Get products with active near expiry
// @route   GET /api/products/near-expiry/active
// @access  Public
exports.getActiveNearExpiry = catchAsync(async (req, res) => {
  const { page = 1, limit = 20, category, brand, sortBy = 'expiryDate', sortOrder = 'asc' } = req.query;
  
  // Build query for active near expiry
  const now = new Date();
  const query = {
    status: 'active',
    isDraft: false,
    approvalStatus: 'approved',
    isNearExpiry: true,
    expiryDate: { $exists: true, $ne: null, $gte: now }, // Only show products that haven't expired yet
    nearExpiryDiscountValue: { $exists: true, $ne: null, $gt: 0 }
  };

  // Add category filter
  if (category) {
    query.categories = category;
  }

  // Add brand filter
  if (brand) {
    query.brand = brand;
  }

  // Build sort object
  let sort = {};
  switch (sortBy) {
    case 'expiryDate':
      sort = { expiryDate: sortOrder === 'desc' ? -1 : 1 };
      break;
    case 'nearExpiryDiscountValue':
      // Sort by discount value
      sort = { nearExpiryDiscountValue: sortOrder === 'desc' ? -1 : 1 };
      break;
    case 'newest':
      sort = { createdAt: -1 };
      break;
    default:
      sort = { expiryDate: 1 };
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const products = await Product.find(query)
    .populate('brand', 'name')
    .populate('categories', 'name')
    .sort(sort)
    .skip(skip)
    .limit(parseInt(limit))
    .select('name slug images regularPrice nearExpiryDiscountType nearExpiryDiscountValue expiryDate isNearExpiry brand categories stock rating reviewCount');

  // Get total count for pagination
  const totalProducts = await Product.countDocuments(query);

  res.status(200).json(
    new ApiResponse(
      200, 
      {
        products,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalProducts / parseInt(limit)),
          totalProducts,
          hasNextPage: skip + products.length < totalProducts,
          hasPrevPage: parseInt(page) > 1
        }
      }, 
      'Active near expiry products retrieved successfully'
    )
  );
});

// @desc    Search products for near expiry (admin)
// @route   GET /api/products/near-expiry/search
// @access  Private/Admin
exports.searchProductsForNearExpiry = catchAsync(async (req, res) => {
  const { q: query, limit = 10 } = req.query;

  if (!query || query.trim().length < 2) {
    return res.status(200).json(
      new ApiResponse(200, [], 'Search query too short')
    );
  }

  const searchQuery = {
    status: 'active',
    isDraft: false,
    $or: [
      { name: { $regex: query, $options: 'i' } },
      { slug: { $regex: query, $options: 'i' } },
      { sku: { $regex: query, $options: 'i' } },
      { searchTags: { $regex: query, $options: 'i' } }
    ]
  };

  const products = await Product.find(searchQuery)
    .select('name slug images regularPrice expiryDate isNearExpiry nearExpiryDiscountType nearExpiryDiscountValue')
    .limit(parseInt(limit))
    .sort({ name: 1 });

  res.status(200).json(
    new ApiResponse(
      200, 
      products, 
      'Products found successfully'
    )
  );
});
