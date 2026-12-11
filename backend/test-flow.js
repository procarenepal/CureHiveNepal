require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./src/models/user.model');
const Product = require('./src/models/product.model');
const Cart = require('./src/models/cart.model');
const { notifyRestockIfNeeded } = require('./src/utils/restockNotifier');

async function testFlow() {
  await mongoose.connect(process.env.MONGODB_URI);
  
  // 1. Create a dummy user
  let user = await User.findOne({ email: 'test_restock@example.com' });
  if (!user) {
    user = await User.create({
      name: 'Test Restock',
      email: 'test_restock@example.com',
      password: 'password123',
      isEmailVerified: true
    });
  }

  // 2. Create a product with 0 stock
  let product = await Product.create({
    name: 'Restock Test Product',
    slug: 'restock-test-product-' + Date.now(),
    description: 'test',
    regularPrice: 100,
    stock: 0,
    status: 'active',
    isDraft: false
  });

  console.log('Created product with 0 stock:', product._id);

  // 3. Add to cart
  let cart = await Cart.findOne({ user: user._id });
  if (!cart) {
    cart = await Cart.create({ user: user._id, items: [] });
  }
  cart.items.push({
    product: product._id,
    quantity: 1
  });
  await cart.save();
  console.log('Added to cart!');

  // 4. Update stock and trigger notification
  console.log('Updating stock from 0 to 10 and triggering notifyRestockIfNeeded...');
  
  await notifyRestockIfNeeded(product._id, 0, 10);
  
  console.log('Test completed.');
  process.exit(0);
}

testFlow().catch(console.error);
