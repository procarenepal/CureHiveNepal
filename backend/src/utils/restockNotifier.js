const Cart = require('../models/cart.model');
const Product = require('../models/product.model');
const { sendRestockNotificationEmail } = require('../services/email.service');

const isOutOfStock = (stock) => stock === undefined || stock === null || stock <= 0;

// Fire-and-forget: emails everyone who has this product in their cart when its
// stock crosses from out-of-stock (<= 0) to available. Never throws — a failure
// here must not break the product/inventory update that triggered it.
const notifyRestockIfNeeded = async (productId, oldStock, newStock) => {
  try {
    if (!isOutOfStock(oldStock) || !(newStock > 0)) {
      return;
    }

    const carts = await Cart.find({ 'items.product': productId }).populate('user', 'name email');
    if (carts.length === 0) {
      return;
    }

    const product = await Product.findById(productId).select('name slug images');
    if (!product) {
      return;
    }

    const notifiedEmails = new Set();
    for (const cart of carts) {
      const user = cart.user;
      if (!user || !user.email || notifiedEmails.has(user.email)) {
        continue;
      }
      notifiedEmails.add(user.email);

      try {
        await sendRestockNotificationEmail(user.email, product, user.name);
      } catch (error) {
        console.error(`Failed to send restock email to ${user.email}:`, error.message);
      }
    }
  } catch (error) {
    console.error('Error checking/sending restock notifications:', error);
  }
};

module.exports = { notifyRestockIfNeeded };
