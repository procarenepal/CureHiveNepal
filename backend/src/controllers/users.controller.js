const User = require('../models/user.model');

// @desc    Get all users/customers
// @route   GET /api/users
// @access  Private/Admin
const getUsers = async (req, res) => {
  try {
    // Aggregate to get actual order counts and total spent
    const usersWithOrders = await User.aggregate([
      { $match: { role: 'user' } },
      {
        $lookup: {
          from: 'orders',
          localField: '_id',
          foreignField: 'user',
          as: 'orders'
        }
      },
      {
        $addFields: {
          totalOrders: { $size: '$orders' },
          totalSpent: { $sum: '$orders.total' },
          lastPurchase: { $max: '$orders.createdAt' },
          lastPurchaseValue: {
            $let: {
              vars: {
                lastOrder: {
                  $arrayElemAt: [
                    {
                      $filter: {
                        input: '$orders',
                        cond: { $eq: ['$$this.createdAt', { $max: '$orders.createdAt' }] }
                      }
                    },
                    0
                  ]
                }
              },
              in: '$$lastOrder.total'
            }
          }
        }
      },
      {
        $project: {
          password: 0,
          orders: 0
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: usersWithOrders
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
  }
};

// @desc    Update user status
// @route   PUT /api/users/:id/status
// @access  Private/Admin
const updateUserStatus = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
  }
};

module.exports = {
  getUsers,
  updateUserStatus
};