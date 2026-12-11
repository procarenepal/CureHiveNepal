const mongoose = require('mongoose');
const Product = require('./src/models/product.model');
const Category = require('./src/models/category.model');
const Brand = require('./src/models/brand.model');
const slugify = require('slugify');

const MONGODB_URI = 'mongodb://localhost:27017/medical_bazzar';

async function seedProducts() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Fetch existing categories and brands
    const categories = await Category.find({});
    const brands = await Brand.find({});

    if (categories.length === 0) {
      console.log('No categories found. Please seed categories first.');
      process.exit(1);
    }
    
    if (brands.length === 0) {
      console.log('No brands found. Seeding a default brand...');
      const defaultBrand = await Brand.create({
        name: 'Default Brand',
        slug: 'default-brand',
        description: 'A default brand for seeded products',
        status: 'active'
      });
      brands.push(defaultBrand);
    }

    console.log(`Found ${categories.length} categories and ${brands.length} brands.`);

    // Sample data for generating products
    const adjectives = ['Premium', 'Advanced', 'Professional', 'Standard', 'Ultra', 'Eco-friendly', 'Medical Grade'];
    const items = ['Gloves', 'Syringe', 'Stethoscope', 'Mask', 'Thermometer', 'Bandage', 'Scalpel', 'Defibrillator', 'Forceps', 'Scissors'];
    const details = ['High quality materials', 'Reliable performance', 'Durable and long-lasting', 'Industry standard', 'FDA approved'];

    const products = [];

    for (let i = 1; i <= 20; i++) {
      const adjective = adjectives[Math.floor(Math.random() * adjectives.length)];
      const item = items[Math.floor(Math.random() * items.length)];
      const name = `${adjective} ${item} - Model ${Math.floor(Math.random() * 1000)}`;
      const slug = slugify(name, { lower: true, strict: true }) + '-' + i;
      
      const category = categories[Math.floor(Math.random() * categories.length)];
      const brand = brands[Math.floor(Math.random() * brands.length)];
      
      const regularPrice = Math.floor(Math.random() * 5000) + 100;
      const stock = Math.floor(Math.random() * 500) + 10;
      const detail = details[Math.floor(Math.random() * details.length)];

      products.push({
        name,
        slug,
        description: `This is a detailed description for ${name}. It features ${detail.toLowerCase()}. Perfect for everyday medical use.`,
        shortDescription: `A brief description of ${name}. ${detail}.`,
        brand: brand._id,
        categories: [category._id],
        regularPrice,
        stock,
        sku: `SKU-${Math.floor(Math.random() * 100000)}`,
        status: 'active',
        approvalStatus: 'approved',
        images: [
          'https://images.unsplash.com/photo-1583324113626-70df0f4deaab?w=500&q=80',
          'https://images.unsplash.com/photo-1584308666744-24d5e4a8b792?w=500&q=80'
        ]
      });
    }

    console.log('Inserting 20 products...');
    await Product.insertMany(products);
    console.log('Successfully seeded 20 products!');
    
  } catch (error) {
    console.error('Error seeding products:', error);
  } finally {
    mongoose.connection.close();
    console.log('MongoDB connection closed.');
  }
}

seedProducts();
