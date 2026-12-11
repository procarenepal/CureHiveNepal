const BulkOrder = require('../models/bulkOrder.model');
const path = require('path');
const fs = require('fs');

// @desc    Create a bulk image order
// @route   POST /api/bulk-orders
// @access  Public (or Private if token exists)
const createBulkOrder = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'Please upload an image of your order list.'
      });
    }

    // req.file is populated by multer.
    const imagePath = `/uploads/${path.basename(req.file.path)}`;
    
    // Check if user is authenticated (optional, depends on if guest checkout is allowed)
    const userId = req.user ? req.user.id : null;

    const bulkOrderData = {
      imagePath,
      customerNotes: req.body.customerNotes || '',
    };

    if (userId) {
      bulkOrderData.user = userId;
    } else {
      bulkOrderData.guestContactInfo = req.body.guestContactInfo || 'Guest';
    }

    const bulkOrder = await BulkOrder.create(bulkOrderData);

    res.status(201).json({
      success: true,
      data: bulkOrder
    });
  } catch (error) {
    console.error('Error creating bulk order:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Get all bulk orders (Admin)
// @route   GET /api/bulk-orders
// @access  Private (Admin)
const getBulkOrders = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const startIndex = (page - 1) * limit;

    const query = {};
    if (req.query.status) {
      query.status = req.query.status;
    }

    const total = await BulkOrder.countDocuments(query);
    const bulkOrders = await BulkOrder.find(query)
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 })
      .skip(startIndex)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: bulkOrders.length,
      pagination: {
        current: page,
        total: Math.ceil(total / limit)
      },
      data: bulkOrders
    });
  } catch (error) {
    console.error('Error fetching bulk orders:', error);
    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
  }
};

// @desc    Get single bulk order (Admin)
// @route   GET /api/bulk-orders/:id
// @access  Private (Admin)
const getBulkOrder = async (req, res) => {
  try {
    const bulkOrder = await BulkOrder.findById(req.params.id).populate('user', 'name email phone');

    if (!bulkOrder) {
      return res.status(404).json({
        success: false,
        error: 'Bulk order not found'
      });
    }

    res.status(200).json({
      success: true,
      data: bulkOrder
    });
  } catch (error) {
    console.error('Error fetching bulk order:', error);
    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
  }
};

// @desc    Update bulk order status (Admin)
// @route   PUT /api/bulk-orders/:id/status
// @access  Private (Admin)
const updateBulkOrderStatus = async (req, res) => {
  try {
    const { status, adminNotes } = req.body;

    const bulkOrder = await BulkOrder.findById(req.params.id);

    if (!bulkOrder) {
      return res.status(404).json({
        success: false,
        error: 'Bulk order not found'
      });
    }

    if (status) bulkOrder.status = status;
    if (adminNotes !== undefined) bulkOrder.adminNotes = adminNotes;

    await bulkOrder.save();

    res.status(200).json({
      success: true,
      data: bulkOrder
    });
  } catch (error) {
    console.error('Error updating bulk order:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

module.exports = {
  createBulkOrder,
  getBulkOrders,
  getBulkOrder,
  updateBulkOrderStatus
};
