require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const Product = require('../src/models/product.model');
const Category = require('../src/models/category.model');
const Brand = require('../src/models/brand.model');

// High-quality generic medical placeholders
const PRODUCT_PLACEHOLDER = 'https://images.unsplash.com/photo-1583324113626-70df0f4deaab?w=600&q=80';
const CATEGORY_PLACEHOLDER = 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?w=800&q=80';
const BRAND_PLACEHOLDER = 'https://images.unsplash.com/photo-1551076805-e1869033e561?w=400&q=80';

const backfillImages = async () => {
  try {
    await connectDB();
    console.log('Connected to MongoDB. Beginning backfill...');

    // 1. Backfill Products
    console.log('\n--- Backfilling Products ---');
    const products = await Product.find({});
    let updatedProducts = 0;
    for (const product of products) {
      if (!product.images || product.images.length === 0 || (product.images.length === 1 && !product.images[0])) {
        product.images = [PRODUCT_PLACEHOLDER];
        await product.save();
        updatedProducts++;
      }
    }
    console.log(`Updated ${updatedProducts} products with missing images.`);

    // 2. Backfill Brands
    console.log('\n--- Backfilling Brands ---');
    const brands = await Brand.find({});
    let updatedBrands = 0;
    for (const brand of brands) {
      if (!brand.picture && !brand.logo) {
        brand.picture = BRAND_PLACEHOLDER;
        await brand.save();
        updatedBrands++;
      }
    }
    console.log(`Updated ${updatedBrands} brands with missing images.`);

    // 3. Backfill Categories
    console.log('\n--- Backfilling Categories ---');
    const categories = await Category.find({});
    let updatedCategories = 0;
    for (const category of categories) {
      if (!category.image) {
        category.image = CATEGORY_PLACEHOLDER;
        await category.save();
        updatedCategories++;
      }
    }
    console.log(`Updated ${updatedCategories} categories with missing images.`);

    console.log('\n✅ Backfill complete! Every item now has an image.');
    process.exit(0);

  } catch (error) {
    console.error('Error during backfill:', error);
    process.exit(1);
  }
};

backfillImages();
