require('dotenv').config();
const mongoose = require('mongoose');

// Use the URI from .env, fallback to localhost only if missing
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/medical_bazzar';

// Define schemas here to run stand-alone easily
const packageDocumentSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, trim: true, default: '' },
  url: { type: String, required: true },
  type: { type: String, default: '' }
}, { _id: false });

const packageSpecificationSchema = new mongoose.Schema({
  key: { type: String, required: true, trim: true },
  value: { type: String, required: true, trim: true }
}, { _id: false });

const clinicSetupPackageSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  type: { type: String, required: true, trim: true, maxlength: 50 },
  price: { type: Number, required: true, min: 0 },
  priceNote: { type: String, trim: true, default: '' },
  discountPercent: { type: Number, min: 0, max: 100, default: 0 },
  description: { type: String, trim: true, maxlength: 1000 },
  features: { type: [String], default: [] },
  specifications: { type: [packageSpecificationSchema], default: [] },
  image: { type: String, default: '' },
  images: { type: [String], default: [] },
  documents: { type: [packageDocumentSchema], default: [] },
  isFeatured: { type: Boolean, default: false },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  order: { type: Number, default: 0 }
}, { timestamps: true });

const ClinicPackage = mongoose.model('ClinicSetupPackage', clinicSetupPackageSchema);

const PACKAGES = [
  {
    name: 'Basic Dental Clinic Setup',
    type: 'Dental',
    price: 350000,
    priceNote: 'Starting from',
    discountPercent: 10,
    description: 'Perfect for new graduates or doctors looking to set up a small, efficient practice. Includes an electronic dental chair, basic scaler, curing light, and essential hand instruments.',
    features: [
      'Electronic Dental Chair with LED Light',
      'Ultrasonic Scaler (Piezo)',
      'LED Curing Light',
      'Air Compressor (1 HP)',
      'Basic Hand Instrument Set (Extraction & Fillings)'
    ],
    image: 'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?w=800&q=80',
    documents: [
      { name: 'Basic_Dental_Equipment_List.pdf', url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', type: 'application/pdf' },
      { name: 'Chair_Specs.pdf', url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', type: 'application/pdf' }
    ],
    isFeatured: true,
    order: 1
  },
  {
    name: 'Premium Advanced Dental Setup',
    type: 'Dental',
    price: 850000,
    priceNote: 'Inclusive of taxes',
    discountPercent: 15,
    description: 'A luxurious setup for a modern, high-end dental practice. Includes premium pneumatic chairs, digital RVG sensors, intraoral cameras, and top-tier sterilization equipment.',
    features: [
      'Premium A-dec/Kavo style Dental Chair',
      'Digital RVG Sensor & Intraoral Camera',
      'Class B Autoclave (18 Liters)',
      'Physiodispenser for Implants',
      'Premium Endodontic Motor'
    ],
    image: 'https://images.unsplash.com/photo-1598256989800-fea5c5ce870b?w=800&q=80',
    documents: [
      { name: 'Premium_Dental_Inventory.xlsx', url: '#', type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }
    ],
    isFeatured: true,
    order: 2
  },
  {
    name: 'Standard Dermatology Clinic',
    type: 'Dermatology',
    price: 450000,
    priceNote: '',
    discountPercent: 5,
    description: 'Complete setup for a standard dermatology or cosmetology practice. Includes examination bed, basic cautery machine, magnifying loops, and sterilization.',
    features: [
      'Motorized Examination Bed',
      'Radio Frequency Cautery Machine',
      'Derma Rollers & Microneedling Pens',
      'Magnifying Loupes with LED',
      'Autoclave and UV Chamber'
    ],
    image: 'https://images.unsplash.com/photo-1616394584738-fc6e612e71c9?w=800&q=80',
    documents: [
      { name: 'Derma_Setup_Guide.pdf', url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', type: 'application/pdf' }
    ],
    isFeatured: false,
    order: 3
  },
  {
    name: 'General Poly-Clinic Package',
    type: 'General',
    price: 250000,
    priceNote: 'Standard Grade',
    discountPercent: 0,
    description: 'A comprehensive, multi-purpose setup designed for general practitioners (GPs) and small poly-clinics. Contains all essentials for patient examination.',
    features: [
      'Examination Table with Cabinets',
      'Stethoscope, BP Apparatus, Thermometers',
      'Minor Surgery / Dressing Kit',
      'Weighing Scale with Height Chart',
      'X-Ray View Box'
    ],
    image: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=800&q=80',
    documents: [
      { name: 'PolyClinic_Checklist.pdf', url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', type: 'application/pdf' }
    ],
    isFeatured: true,
    order: 4
  }
];

async function seedPackages() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    console.log('🗑️ Clearing existing clinic packages...');
    await ClinicPackage.deleteMany({});

    console.log('🌱 Seeding new clinic packages...');
    for (const pkg of PACKAGES) {
      await ClinicPackage.create({ ...pkg, status: 'active' });
      console.log(`  ✅ Created: ${pkg.name}`);
    }

    console.log('\n🎉 Successfully seeded Clinic Packages!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

seedPackages();
