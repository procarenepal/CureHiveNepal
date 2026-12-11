require('dotenv').config();
const mongoose = require('mongoose');
const { notifyRestockIfNeeded } = require('./src/utils/restockNotifier');
const Product = require('./src/models/product.model');
const Cart = require('./src/models/cart.model');

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  
  // Find a product
  const product = await Product.findOne();
  console.log('Testing with product:', product.name, product._id);

  // See if any carts have this product
  const carts = await Cart.find({ 'items.product': product._id }).populate('user', 'name email');
  console.log(`Found ${carts.length} carts containing this product.`);

  if (carts.length > 0) {
    console.log('Calling notifyRestockIfNeeded...');
    await notifyRestockIfNeeded(product._id, 0, 10);
  } else {
    console.log('No carts found. Add this product to a cart first.');
  }

  process.exit(0);
}

run();
