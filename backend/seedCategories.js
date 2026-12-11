/**
 * Seed Script: Creates Dental, Skincare, and Surgical categories
 * Run with: node seedCategories.js
 */

const mongoose = require('mongoose');

const MONGODB_URI = 'mongodb://localhost:27017/medical_bazzar';

// Minimal Category schema (matching the real model)
const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, unique: true },
  description: { type: String },
  parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
  ancestors: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
  level: { type: Number, default: 0 },
  image: { type: String },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  featured: { type: Boolean, default: false },
  tags: { type: [String], default: [] },
}, { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } });

const Category = mongoose.model('Category', categorySchema);

const TOP_LEVEL_CATEGORIES = [
  {
    name: 'Surgical Supplies',
    slug: 'surgical-supplies',
    description: 'High-quality surgical instruments and supplies for medical professionals.',
    featured: true,
    tags: ['surgical', 'surgery', 'instruments', 'operation'],
    image: 'https://images.unsplash.com/photo-1551076805-e1869033e561?w=800&q=80',
  },
  {
    name: 'Dental Supplies',
    slug: 'dental-supplies',
    description: 'Professional dental equipment, tools, and consumables.',
    featured: true,
    tags: ['dental', 'dentistry', 'oral', 'teeth'],
    image: 'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?w=800&q=80',
  },
  {
    name: 'Skincare Supplies',
    slug: 'skincare-supplies',
    description: 'Medical-grade skincare products and dermatology supplies.',
    featured: true,
    tags: ['skincare', 'skin', 'dermatology', 'cosmetics'],
    image: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=800&q=80',
  },
];

const SUB_CATEGORIES = {
  'Surgical Supplies': [
    { name: 'General Surgery', slug: 'general-surgery', description: 'General surgical instruments and tools.', image: 'https://images.unsplash.com/photo-1583324113626-70df0f4deaab?w=600&q=80' },
    { name: 'Orthopedic Surgery', slug: 'orthopedic-surgery', description: 'Orthopedic surgical equipment and implants.', image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&q=80' },
    { name: 'Disposable Surgical Supplies', slug: 'disposable-surgical-supplies', description: 'Single-use surgical items.', image: 'https://images.unsplash.com/photo-1584308666744-24d5e4785b46?w=600&q=80' },
    { name: 'Sterilization Equipment', slug: 'sterilization-equipment', description: 'Sterilization and disinfection equipment.', image: 'https://images.unsplash.com/photo-1631549916768-4119b2e5f926?w=600&q=80' },
  ],
  'Dental Supplies': [
    { name: 'Dental Instruments', slug: 'dental-instruments', description: 'Professional dental hand instruments.', image: 'https://images.unsplash.com/photo-1598256989800-fea5c5ce870b?w=600&q=80' },
    { name: 'Dental Implants', slug: 'dental-implants', description: 'Implant systems and components.', image: 'https://images.unsplash.com/photo-1628177142898-93e46e623636?w=600&q=80' },
    { name: 'Dental Consumables', slug: 'dental-consumables', description: 'Disposable dental materials and supplies.', image: 'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?w=600&q=80' },
    { name: 'Dental Imaging', slug: 'dental-imaging', description: 'X-ray and imaging equipment for dental use.', image: 'https://images.unsplash.com/photo-1576086213369-97a306d36557?w=600&q=80' },
  ],
  'Skincare Supplies': [
    { name: 'Wound Care', slug: 'wound-care', description: 'Dressings, bandages and wound management products.', image: 'https://images.unsplash.com/photo-1584017911766-d451b3d0e843?w=600&q=80' },
    { name: 'Dermatology Equipment', slug: 'dermatology-equipment', description: 'Professional skin treatment devices.', image: 'https://images.unsplash.com/photo-1616394584738-fc6e612e71c9?w=600&q=80' },
    { name: 'Medical Skincare Products', slug: 'medical-skincare-products', description: 'Prescription and clinical skincare.', image: 'https://images.unsplash.com/photo-1556228720-1c2ba6ba99e9?w=600&q=80' },
    { name: 'Sun Protection', slug: 'sun-protection', description: 'SPF and UV protection products.', image: 'https://images.unsplash.com/photo-1526413232644-8a40f41ce931?w=600&q=80' },
  ],
};

async function seed() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    let created = 0;
    let skipped = 0;

    for (const catData of TOP_LEVEL_CATEGORIES) {
      // Check if category already exists (by slug)
      const existing = await Category.findOne({ slug: catData.slug });
      let parent;
      if (existing) {
        parent = await Category.findByIdAndUpdate(existing._id, { ...catData }, { new: true });
        console.log(`🔄  Updated (already existed): ${catData.name}`);
      } else {
        parent = await Category.create({
          ...catData,
          level: 0,
          parentId: null,
          ancestors: [],
          status: 'active',
        });
        console.log(`✅ Created: ${parent.name} (ID: ${parent._id})`);
        created++;
      }

      // Create sub-categories
      const subs = SUB_CATEGORIES[catData.name] || [];
      for (const sub of subs) {
        const existingSub = await Category.findOne({ slug: sub.slug });
        if (existingSub) {
          await Category.findByIdAndUpdate(existingSub._id, { ...sub }, { new: true });
          console.log(`   🔄  Sub-category updated: ${sub.name}`);
          continue;
        }
        const child = await Category.create({
          ...sub,
          level: 1,
          parentId: parent._id,
          ancestors: [parent._id],
          status: 'active',
          featured: false,
        });
        console.log(`   ✅ Sub-category: ${child.name}`);
        created++;
      }
    }

    console.log('\n🎉 Seeding complete!');
    console.log(`   Created: ${created} categories`);
    console.log(`   Skipped: ${skipped} (already existed)`);
    console.log('\n📌 Next steps:');
    console.log('   1. Go to Admin Panel → Products');
    console.log('   2. Assign your products to the new categories');
    console.log('   3. Refresh your homepage to see the new sections!');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
}

seed();
