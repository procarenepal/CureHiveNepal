require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const Product = require('../src/models/product.model');
const Category = require('../src/models/category.model');
const Brand = require('../src/models/brand.model');
const Vendor = require('../src/models/vendor.model');
const slugify = require('slugify');

const seedProducts = async () => {
  try {
    await connectDB();

    console.log('Fetching dependencies (Category, Brand, Vendor)...');
    const categories = await Category.find({});
    const getCat = (slug) => {
      const c = categories.find(c => c.slug === slug);
      if (!c) console.warn(`Warning: Category ${slug} not found.`);
      return c ? c._id : null;
    };

    const vendor = await Vendor.findOne({});
    if (!vendor) {
      console.error('Error: You need at least one Vendor in the DB.');
      process.exit(1);
    }

    console.log('Setting up 10 Brands...');
    const brandsData = [
      { name: 'MedTech Pro',           slug: 'medtech-pro',           logo: 'https://images.unsplash.com/photo-1530497610245-94d3c16cda28?w=150&h=150&fit=crop' },
      { name: 'DentalCare Inc.',        slug: 'dentalcare-inc',        logo: 'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?w=150&h=150&fit=crop' },
      { name: 'SkinMedica',             slug: 'skinmedica',            logo: 'https://images.unsplash.com/photo-1556228720-1c2ba6ba99e9?w=150&h=150&fit=crop' },
      { name: 'OrthoCare Solutions',    slug: 'orthocare-solutions',   logo: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=150&h=150&fit=crop' },
      { name: 'Visionary Medical',      slug: 'visionary-medical',     logo: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=150&h=150&fit=crop' },
      { name: 'PureHealth Diagnostics', slug: 'purehealth-diagnostics',logo: 'https://images.unsplash.com/photo-1576671081837-49000212a370?w=150&h=150&fit=crop' },
      { name: 'SurgiEquip Pro',         slug: 'surgiequip-pro',        logo: 'https://images.unsplash.com/photo-1551076805-e1869033e561?w=150&h=150&fit=crop' },
      { name: 'DermaClinical',          slug: 'dermaclinical',         logo: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=150&h=150&fit=crop' },
      { name: 'WellnessTech',           slug: 'wellnesstech',          logo: 'https://images.unsplash.com/photo-1542736667-069246bdbc6d?w=150&h=150&fit=crop' },
      { name: 'Vitality Instruments',   slug: 'vitality-instruments',  logo: 'https://images.unsplash.com/photo-1584308666744-24d5e4785b46?w=150&h=150&fit=crop' }
    ];

    const brandIds = {};
    for (const b of brandsData) {
      let brand = await Brand.findOne({ slug: b.slug });
      if (!brand) {
        brand = await Brand.create({ ...b, status: 'active', featured: true, picture: b.logo });
      } else {
        brand.picture = b.logo;
        await brand.save();
      }
      brandIds[b.name] = brand._id;
    }

    console.log('Clearing old seeded products...');
    await Product.deleteMany({ sku: { $regex: /^SKU-/ } });

    // ── Categories ────────────────────────────────────────────────
    const surgicalId = getCat('surgical-supplies');
    const dentalId   = getCat('dental-supplies');
    const skincareId = getCat('skincare-supplies');
    const genSurg    = getCat('general-surgery');
    const orthoSurg  = getCat('orthopedic-surgery');
    const dispSurg   = getCat('disposable-surgical-supplies');
    const sterilEq   = getCat('sterilization-equipment');
    const dentInst   = getCat('dental-instruments');
    const dentImpl   = getCat('dental-implants');
    const dentCons   = getCat('dental-consumables');
    const dentImag   = getCat('dental-imaging');
    const woundCare  = getCat('wound-care');
    const dermaEq    = getCat('dermatology-equipment');
    const medSkin    = getCat('medical-skincare-products');
    const sunProt    = getCat('sun-protection');

    // ── Reusable attribute config builder ────────────────────────
    const makeAttr = (name, values, imgSets) => ({
      attributeGroups: [{ parentAttribute: { name, values }, childAttributes: [] }],
      variants: values.map((val, i) => ({
        attributes: { [name]: val },
        images: imgSets[i % imgSets.length],
        stock: Math.floor(Math.random() * 80) + 10,
        sku: '', price: 0
      })),
      hasVariantImages: true
    });

    // ── Shared image pools ────────────────────────────────────────
    const surgImgs = [
      ['https://images.unsplash.com/photo-1584982751601-97d8cb0f66fc?w=600&q=80', 'https://images.unsplash.com/photo-1551076805-e1869033e561?w=600&q=80'],
      ['https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=600&q=80', 'https://images.unsplash.com/photo-1584308666744-24d5e4785b46?w=600&q=80'],
      ['https://images.unsplash.com/photo-1576671081837-49000212a370?w=600&q=80', 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&q=80'],
      ['https://images.unsplash.com/photo-1512678080530-7760d81faba6?w=600&q=80', 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=600&q=80'],
      ['https://images.unsplash.com/photo-1586942368476-c05220619570?w=600&q=80', 'https://images.unsplash.com/photo-1584726897925-50fb7cc0fc1f?w=600&q=80'],
      ['https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=600&q=80', 'https://images.unsplash.com/photo-1576086213369-97a306d36557?w=600&q=80'],
    ];
    const dentImgs = [
      ['https://images.unsplash.com/photo-1598256989800-fea5c5ce870b?w=600&q=80', 'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?w=600&q=80'],
      ['https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?w=600&q=80', 'https://images.unsplash.com/photo-1551076805-e1869033e561?w=600&q=80'],
      ['https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=600&q=80', 'https://images.unsplash.com/photo-1584308666744-24d5e4785b46?w=600&q=80'],
      ['https://images.unsplash.com/photo-1512678080530-7760d81faba6?w=600&q=80', 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=600&q=80'],
      ['https://images.unsplash.com/photo-1576671081837-49000212a370?w=600&q=80', 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=600&q=80'],
    ];
    const skinImgs = [
      ['https://images.unsplash.com/photo-1556228720-1c2ba6ba99e9?w=600&q=80', 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&q=80'],
      ['https://images.unsplash.com/photo-1618331835717-801e976710b2?w=600&q=80', 'https://images.unsplash.com/photo-1526413232644-8a40f41ce931?w=600&q=80'],
      ['https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=600&q=80', 'https://images.unsplash.com/photo-1618331835717-801e976710b2?w=600&q=80'],
      ['https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&q=80', 'https://images.unsplash.com/photo-1556228720-1c2ba6ba99e9?w=600&q=80'],
    ];

    // ── Attribute configs ─────────────────────────────────────────

    // Braces / wearable supports
    const sizeClothingAttr    = makeAttr('Size',     ['S','M','L','XL','XXL'],       surgImgs);
    const sizeOrthoAttr       = makeAttr('Size',     ['S','M','L','XL'],             surgImgs);
    const gloveAttr           = makeAttr('Size',     ['XS','S','M','L','XL'],        surgImgs);
    const crutchHeightAttr    = makeAttr('Height',   ['Short (4\'0"-5\'4")', 'Medium (5\'4"-5\'10")', 'Tall (5\'10"-6\'4")'], surgImgs);

    // Scalpels / blades
    const bladeAttr           = makeAttr('Blade No', ['#10','#11','#12','#15','#20','#22'], surgImgs);

    // Sterilizer capacity
    const autoClaveCapAttr    = makeAttr('Capacity', ['18L','23L','28L','50L'],       surgImgs);
    const uvCapAttr           = makeAttr('Capacity', ['15L','25L','50L','100L'],      surgImgs);

    // Cuff size for BP monitor
    const bpCuffAttr          = makeAttr('Cuff Size',['Small (S/M)','Standard (L/XL)','Extra-Large (XL/XXL)'], surgImgs);

    // Nebulizer type
    const nebulizerTypeAttr   = makeAttr('Type',     ['Piston/Compressor','Ultrasonic','Mesh'],  surgImgs);

    // Oxygen concentrator capacity
    const oxygenCapAttr       = makeAttr('Flow Rate', ['1-3 L/min','3-5 L/min','5-8 L/min','8-10 L/min'], surgImgs);

    // CPAP pressure range
    const cpapPressureAttr    = makeAttr('Pressure', ['4-20 cmH₂O','4-25 cmH₂O','Auto-CPAP'], surgImgs);

    // Massage gun head attachments
    const massageHeadAttr     = makeAttr('Head Type',['Ball','Flat','Fork','Bullet','Air Cushion'], surgImgs);

    // Tuning fork frequency
    const tuningForkAttr      = makeAttr('Frequency',['128 Hz','256 Hz','512 Hz','1024 Hz','2048 Hz'], surgImgs);

    // Stethoscope chest piece
    const stethoAttr          = makeAttr('Tube Length',['27 inch','30 inch (Standard)','32 inch'],  surgImgs);

    // Dental forceps type
    const forcepsAttr         = makeAttr('Type',     ['#1 Upper Universal','#16 Upper Molar','#18 Lower Molar','#150 Upper Universal','#23 Lower Universal'], dentImgs);

    // Dental mirror size
    const mirrorAttr          = makeAttr('Mirror Size',['#3 (Small)','#4 (Medium)','#5 (Large)'], dentImgs);

    // Dental implant diameter
    const implantDiamAttr     = makeAttr('Diameter',  ['3.0mm','3.5mm','4.0mm','4.5mm','5.0mm'], dentImgs);

    // Composite shade
    const compositeShadeAttr  = makeAttr('Shade',     ['A1','A2','A3','A3.5','B1','B2','C2'], dentImgs);

    // X-Ray sensor size
    const xraySensorAttr      = makeAttr('Sensor Size',['Size 0 (Pedo)','Size 1 (Adult Anterior)','Size 2 (Adult Posterior)'], dentImgs);

    // Whitening gel volume
    const whiteningVolAttr    = makeAttr('Volume',    ['10ml','20ml','30ml'], dentImgs);

    // Skincare volumes
    const volSmAttr           = makeAttr('Volume',    ['30ml','50ml','100ml'],         skinImgs);
    const volLgAttr           = makeAttr('Volume',    ['30ml','50ml','100ml','200ml'], skinImgs);
    const volSunAttr          = makeAttr('Volume',    ['50ml','100ml','200ml'],        skinImgs);

    // Hydrocolloid patch size
    const patchSizeAttr       = makeAttr('Patch Size',['5x5cm','10x10cm','15x15cm','20x20cm'], skinImgs);

    // ── Product catalog ───────────────────────────────────────────
    const productsData = [

      // ── Orthopedic & Surgical ──────────────────────────────────
      {
        name: 'Orthopedic Knee Brace',
        brand: 'OrthoCare Solutions', cat: [surgicalId, orthoSurg],
        imgs: ['https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&q=80', 'https://images.unsplash.com/photo-1576671081837-49000212a370?w=600&q=80', 'https://images.unsplash.com/photo-1584308666744-24d5e4785b46?w=600&q=80'],
        attrConfig: sizeClothingAttr, sizes: ['S','M','L','XL','XXL'],
        short: 'Adjustable knee support with medical-grade compression for post-op recovery and sports injuries.'
      },
      {
        name: 'Adjustable Crutches Set',
        brand: 'OrthoCare Solutions', cat: [surgicalId, orthoSurg],
        imgs: ['https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=600&q=80', 'https://images.unsplash.com/photo-1512678080530-7760d81faba6?w=600&q=80', 'https://images.unsplash.com/photo-1576671081837-49000212a370?w=600&q=80'],
        attrConfig: crutchHeightAttr, sizes: ['Short (4\'0"-5\'4")', 'Medium (5\'4"-5\'10")', 'Tall (5\'10"-6\'4")'],
        short: 'Lightweight aluminum crutches with ergonomic grip pads. Height adjustable for a perfect fit.'
      },
      {
        name: 'Cervical Collar Neck Brace',
        brand: 'OrthoCare Solutions', cat: [surgicalId, orthoSurg],
        imgs: ['https://images.unsplash.com/photo-1512678080530-7760d81faba6?w=600&q=80', 'https://images.unsplash.com/photo-1576671081837-49000212a370?w=600&q=80', 'https://images.unsplash.com/photo-1584308666744-24d5e4785b46?w=600&q=80'],
        attrConfig: sizeOrthoAttr, sizes: ['S','M','L','XL'],
        short: 'Soft foam cervical collar providing gentle neck immobilization for whiplash and cervical strain.'
      },
      {
        name: 'Advanced Surgical Scalpel Set',
        brand: 'SurgiEquip Pro', cat: [surgicalId, genSurg],
        imgs: ['https://images.unsplash.com/photo-1584982751601-97d8cb0f66fc?w=600&q=80', 'https://images.unsplash.com/photo-1551076805-e1869033e561?w=600&q=80', 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=600&q=80'],
        attrConfig: bladeAttr, sizes: ['#10','#11','#12','#15','#20','#22'],
        short: 'Precision surgical scalpels with stainless steel blades. Select blade number for your procedure.'
      },
      {
        name: 'Surgical Mask Box (100 pcs)',
        brand: 'SurgiEquip Pro', cat: [surgicalId, dispSurg],
        imgs: ['https://images.unsplash.com/photo-1586942368476-c05220619570?w=600&q=80', 'https://images.unsplash.com/photo-1584726897925-50fb7cc0fc1f?w=600&q=80', 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=600&q=80'],
        attrConfig: makeAttr('Type', ['Standard 3-Ply','N95 Respirator','Surgical Level 2','Surgical Level 3'], surgImgs),
        sizes: ['Standard 3-Ply','N95 Respirator','Surgical Level 2','Surgical Level 3'],
        short: '3-ply medical face masks offering effective fluid resistance and bacterial filtration efficiency.'
      },
      {
        name: 'Sterile Surgical Gloves',
        brand: 'SurgiEquip Pro', cat: [surgicalId, dispSurg],
        imgs: ['https://images.unsplash.com/photo-1584726897925-50fb7cc0fc1f?w=600&q=80', 'https://images.unsplash.com/photo-1586942368476-c05220619570?w=600&q=80', 'https://images.unsplash.com/photo-1576671081837-49000212a370?w=600&q=80'],
        attrConfig: gloveAttr, sizes: ['XS','S','M','L','XL'],
        short: 'Powder-free latex surgical gloves with excellent tactile sensitivity and secure grip for OR use.'
      },
      {
        name: 'Autoclave Sterilizer Machine',
        brand: 'SurgiEquip Pro', cat: [surgicalId, sterilEq],
        imgs: ['https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=600&q=80', 'https://images.unsplash.com/photo-1584308666744-24d5e4785b46?w=600&q=80', 'https://images.unsplash.com/photo-1576671081837-49000212a370?w=600&q=80'],
        attrConfig: autoClaveCapAttr, sizes: ['18L','23L','28L','50L'],
        short: 'Class B autoclave with pre-vacuum cycle. Fully automated with digital display and safety lock.'
      },
      {
        name: 'UV Sterilization Cabinet',
        brand: 'SurgiEquip Pro', cat: [surgicalId, sterilEq],
        imgs: ['https://images.unsplash.com/photo-1584308666744-24d5e4785b46?w=600&q=80', 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=600&q=80', 'https://images.unsplash.com/photo-1512678080530-7760d81faba6?w=600&q=80'],
        attrConfig: uvCapAttr, sizes: ['15L','25L','50L','100L'],
        short: 'Dual UV-C lamp sterilization cabinet for instruments and small medical tools. Timer-controlled.'
      },

      // ── Dental ────────────────────────────────────────────────
      {
        name: 'Dental Extraction Forceps',
        brand: 'DentalCare Inc.', cat: [dentalId, dentInst],
        imgs: ['https://images.unsplash.com/photo-1598256989800-fea5c5ce870b?w=600&q=80', 'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?w=600&q=80', 'https://images.unsplash.com/photo-1551076805-e1869033e561?w=600&q=80'],
        attrConfig: forcepsAttr, sizes: ['#1 Upper Universal','#16 Upper Molar','#18 Lower Molar','#150 Upper Universal','#23 Lower Universal'],
        short: 'German stainless steel extraction forceps with serrated beaks for secure tooth grip during extractions.'
      },
      {
        name: 'Dental Mirror & Probe Set',
        brand: 'DentalCare Inc.', cat: [dentalId, dentInst],
        imgs: ['https://images.unsplash.com/photo-1606811841689-23dfddce3e95?w=600&q=80', 'https://images.unsplash.com/photo-1598256989800-fea5c5ce870b?w=600&q=80', 'https://images.unsplash.com/photo-1551076805-e1869033e561?w=600&q=80'],
        attrConfig: mirrorAttr, sizes: ['#3 (Small)','#4 (Medium)','#5 (Large)'],
        short: 'Front-surface rhodium mirror with anti-fog coating. Paired with a calibrated periodontal probe.'
      },
      {
        name: 'Premium Titanium Implant',
        brand: 'DentalCare Inc.', cat: [dentalId, dentImpl],
        imgs: ['https://images.unsplash.com/photo-1551076805-e1869033e561?w=600&q=80', 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=600&q=80', 'https://images.unsplash.com/photo-1584308666744-24d5e4785b46?w=600&q=80'],
        attrConfig: implantDiamAttr, sizes: ['3.0mm','3.5mm','4.0mm','4.5mm','5.0mm'],
        short: 'Grade 4 pure titanium dental implant with SLA surface treatment for osseointegration. ISO certified.'
      },
      {
        name: 'Dental Composite Syringe',
        brand: 'DentalCare Inc.', cat: [dentalId, dentCons],
        imgs: ['https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?w=600&q=80', 'https://images.unsplash.com/photo-1512678080530-7760d81faba6?w=600&q=80', 'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?w=600&q=80'],
        attrConfig: compositeShadeAttr, sizes: ['A1','A2','A3','A3.5','B1','B2','C2'],
        short: 'Light-cured nanofill composite resin for anterior and posterior restorations. Available in multiple VITA shades.'
      },
      {
        name: 'Intraoral X-Ray Sensor',
        brand: 'DentalCare Inc.', cat: [dentalId, dentImag],
        imgs: ['https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=600&q=80', 'https://images.unsplash.com/photo-1551076805-e1869033e561?w=600&q=80', 'https://images.unsplash.com/photo-1584308666744-24d5e4785b46?w=600&q=80'],
        attrConfig: xraySensorAttr, sizes: ['Size 0 (Pedo)','Size 1 (Adult Anterior)','Size 2 (Adult Posterior)'],
        short: 'High-definition CMOS intraoral sensor with USB connectivity. Instant imaging with low radiation exposure.'
      },
      {
        name: 'Professional Teeth Whitening Gel',
        brand: 'DentalCare Inc.', cat: [dentalId, dentCons],
        imgs: ['https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=600&q=80', 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&q=80', 'https://images.unsplash.com/photo-1618331835717-801e976710b2?w=600&q=80'],
        attrConfig: whiteningVolAttr, sizes: ['10ml','20ml','30ml'],
        short: '35% carbamide peroxide professional whitening gel. Clinically proven for up to 8 shades whiter teeth.'
      },

      // ── Skincare & Dermatology ─────────────────────────────────
      {
        name: 'Advanced Healing Hydrocolloid Patch',
        brand: 'DermaClinical', cat: [skincareId, woundCare],
        imgs: ['https://images.unsplash.com/photo-1556228720-1c2ba6ba99e9?w=600&q=80', 'https://images.unsplash.com/photo-1618331835717-801e976710b2?w=600&q=80', 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&q=80'],
        attrConfig: patchSizeAttr, sizes: ['5x5cm','10x10cm','15x15cm','20x20cm'],
        short: 'Moisture-retentive hydrocolloid wound dressings for chronic and acute wounds. Promotes healing.'
      },
      {
        name: 'Medical Grade Scar Ointment',
        brand: 'DermaClinical', cat: [skincareId, woundCare],
        imgs: ['https://images.unsplash.com/photo-1618331835717-801e976710b2?w=600&q=80', 'https://images.unsplash.com/photo-1556228720-1c2ba6ba99e9?w=600&q=80', 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&q=80'],
        attrConfig: volLgAttr, sizes: ['30ml','50ml','100ml','200ml'],
        short: 'Silicone-based scar ointment for hypertrophic and keloid scars. Softens and flattens scar tissue.'
      },
      {
        name: 'Clinical Microdermabrasion Machine',
        brand: 'DermaClinical', cat: [skincareId, dermaEq],
        imgs: ['https://images.unsplash.com/photo-1512678080530-7760d81faba6?w=600&q=80', 'https://images.unsplash.com/photo-1584308666744-24d5e4785b46?w=600&q=80', 'https://images.unsplash.com/photo-1576671081837-49000212a370?w=600&q=80'],
        attrConfig: makeAttr('Kit Type', ['Basic (1 Tip)', 'Standard (3 Tips)', 'Professional (6 Tips)'], skinImgs),
        sizes: ['Basic (1 Tip)', 'Standard (3 Tips)', 'Professional (6 Tips)'],
        short: 'Diamond-tip microdermabrasion system for skin resurfacing, acne scar reduction, and exfoliation.'
      },
      {
        name: 'Hydrating Eczema Therapy Cream',
        brand: 'SkinMedica', cat: [skincareId, medSkin],
        imgs: ['https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=600&q=80', 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&q=80', 'https://images.unsplash.com/photo-1618331835717-801e976710b2?w=600&q=80'],
        attrConfig: volSunAttr, sizes: ['50ml','100ml','200ml'],
        short: 'Ceramide-rich eczema therapy cream that restores the skin barrier and relieves itching.'
      },
      {
        name: 'Anti-Aging Retinol Serum 2%',
        brand: 'SkinMedica', cat: [skincareId, medSkin],
        imgs: ['https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&q=80', 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=600&q=80', 'https://images.unsplash.com/photo-1618331835717-801e976710b2?w=600&q=80'],
        attrConfig: volSmAttr, sizes: ['30ml','50ml','100ml'],
        short: 'Clinical-strength 2% retinol serum that visibly reduces fine lines, wrinkles, and dark spots.'
      },
      {
        name: 'SPF 50+ Broad Spectrum Sunscreen',
        brand: 'SkinMedica', cat: [skincareId, sunProt],
        imgs: ['https://images.unsplash.com/photo-1526413232644-8a40f41ce931?w=600&q=80', 'https://images.unsplash.com/photo-1618331835717-801e976710b2?w=600&q=80', 'https://images.unsplash.com/photo-1556228720-1c2ba6ba99e9?w=600&q=80'],
        attrConfig: volSunAttr, sizes: ['50ml','100ml','200ml'],
        short: 'Broad-spectrum UVA/UVB protection with SPF 50+. Lightweight, non-greasy, dermatologist tested.'
      },

      // ── Diagnostics & General MedTech ─────────────────────────
      {
        name: 'Digital Blood Pressure Monitor',
        brand: 'PureHealth Diagnostics', cat: [surgicalId],
        imgs: ['https://images.unsplash.com/photo-1576086213369-97a306d36557?w=600&q=80', 'https://images.unsplash.com/photo-1584308666744-24d5e4785b46?w=600&q=80', 'https://images.unsplash.com/photo-1576671081837-49000212a370?w=600&q=80'],
        attrConfig: bpCuffAttr, sizes: ['Small (S/M)','Standard (L/XL)','Extra-Large (XL/XXL)'],
        short: 'Clinically validated upper arm BP monitor with memory storage for 60 readings. Irregular heartbeat detection.'
      },
      {
        name: 'Fingertip Pulse Oximeter',
        brand: 'PureHealth Diagnostics', cat: [surgicalId],
        imgs: ['https://images.unsplash.com/photo-1584308666744-24d5e4785b46?w=600&q=80', 'https://images.unsplash.com/photo-1576086213369-97a306d36557?w=600&q=80', 'https://images.unsplash.com/photo-1512678080530-7760d81faba6?w=600&q=80'],
        attrConfig: makeAttr('Display Type', ['Single OLED', 'Dual OLED', 'Large LCD'], surgImgs),
        sizes: ['Single OLED', 'Dual OLED', 'Large LCD'],
        short: 'Accurate SpO2 and pulse rate measurement in seconds. Suitable for adults and pediatric patients.'
      },
      {
        name: 'Infrared Forehead Thermometer',
        brand: 'PureHealth Diagnostics', cat: [surgicalId],
        imgs: ['https://images.unsplash.com/photo-1584308666744-24d5e4785b46?w=600&q=80', 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=600&q=80', 'https://images.unsplash.com/photo-1576671081837-49000212a370?w=600&q=80'],
        attrConfig: makeAttr('Mode', ['Forehead Only', 'Forehead + Ear', 'Forehead + Object + Room'], surgImgs),
        sizes: ['Forehead Only', 'Forehead + Ear', 'Forehead + Object + Room'],
        short: 'Non-contact infrared thermometer with 1-second reading. Color-coded fever alert for all age groups.'
      },
      {
        name: 'Advanced Cardiology Stethoscope',
        brand: 'Vitality Instruments', cat: [surgicalId, genSurg],
        imgs: ['https://images.unsplash.com/photo-1584982751601-97d8cb0f66fc?w=600&q=80', 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=600&q=80', 'https://images.unsplash.com/photo-1551076805-e1869033e561?w=600&q=80'],
        attrConfig: stethoAttr, sizes: ['27 inch','30 inch (Standard)','32 inch'],
        short: 'Dual-head acoustic stethoscope with tunable diaphragm for high-frequency and low-frequency sounds.'
      },
      {
        name: 'Diagnostic Otoscope Ophthalmoscope Set',
        brand: 'Vitality Instruments', cat: [surgicalId, genSurg],
        imgs: ['https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=600&q=80', 'https://images.unsplash.com/photo-1584982751601-97d8cb0f66fc?w=600&q=80', 'https://images.unsplash.com/photo-1576671081837-49000212a370?w=600&q=80'],
        attrConfig: makeAttr('Bundle', ['Otoscope Only', 'Ophthalmoscope Only', 'Complete Set (Both)'], surgImgs),
        sizes: ['Otoscope Only', 'Ophthalmoscope Only', 'Complete Set (Both)'],
        short: 'Fiber optic diagnostic set with halogen illumination. Perfect for ENT and eye examinations.'
      },
      {
        name: 'Professional Tuning Fork Set',
        brand: 'Vitality Instruments', cat: [surgicalId],
        imgs: ['https://images.unsplash.com/photo-1551076805-e1869033e561?w=600&q=80', 'https://images.unsplash.com/photo-1584982751601-97d8cb0f66fc?w=600&q=80', 'https://images.unsplash.com/photo-1576671081837-49000212a370?w=600&q=80'],
        attrConfig: tuningForkAttr, sizes: ['128 Hz','256 Hz','512 Hz','1024 Hz','2048 Hz'],
        short: 'Medical grade aluminum alloy tuning forks for Rinne and Weber hearing tests and vibration sense testing.'
      },

      // ── Wellness & Respiratory ─────────────────────────────────
      {
        name: 'Portable Nebulizer Machine',
        brand: 'WellnessTech', cat: [surgicalId],
        imgs: ['https://images.unsplash.com/photo-1584308666744-24d5e4785b46?w=600&q=80', 'https://images.unsplash.com/photo-1576671081837-49000212a370?w=600&q=80', 'https://images.unsplash.com/photo-1512678080530-7760d81faba6?w=600&q=80'],
        attrConfig: nebulizerTypeAttr, sizes: ['Piston/Compressor','Ultrasonic','Mesh'],
        short: 'Quiet and efficient nebulizer for asthma and COPD medication delivery. Includes adult and child masks.'
      },
      {
        name: 'Oxygen Concentrator 10L',
        brand: 'WellnessTech', cat: [surgicalId],
        imgs: ['https://images.unsplash.com/photo-1512678080530-7760d81faba6?w=600&q=80', 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=600&q=80', 'https://images.unsplash.com/photo-1576671081837-49000212a370?w=600&q=80'],
        attrConfig: oxygenCapAttr, sizes: ['1-3 L/min','3-5 L/min','5-8 L/min','8-10 L/min'],
        short: 'Dual-flow oxygen concentrator with molecular sieve technology. Delivers 93%±3% oxygen purity.'
      },
      {
        name: 'Percussion Massage Gun',
        brand: 'WellnessTech', cat: [surgicalId, orthoSurg],
        imgs: ['https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=600&q=80', 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&q=80', 'https://images.unsplash.com/photo-1576671081837-49000212a370?w=600&q=80'],
        attrConfig: massageHeadAttr, sizes: ['Ball','Flat','Fork','Bullet','Air Cushion'],
        short: 'Professional deep-tissue percussion massage gun with 30 speed settings and 6-hour battery life.'
      },
      {
        name: 'CPAP Machine with Humidifier',
        brand: 'WellnessTech', cat: [surgicalId],
        imgs: ['https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=600&q=80', 'https://images.unsplash.com/photo-1512678080530-7760d81faba6?w=600&q=80', 'https://images.unsplash.com/photo-1584308666744-24d5e4785b46?w=600&q=80'],
        attrConfig: cpapPressureAttr, sizes: ['4-20 cmH₂O','4-25 cmH₂O','Auto-CPAP'],
        short: 'Auto-adjusting CPAP with integrated heated humidifier and Smart-Ramp technology for sleep apnea.'
      },
    ];

    // ── Build product documents ───────────────────────────────────
    const productsToCreate = [];
    const editions = ['Basic', 'Pro', 'Ultra', 'Elite'];
    let skuCounter = 0;

    editions.forEach((edition) => {
      productsData.forEach((p) => {
        const uniqueName = `${p.name} ${edition} - ${Math.floor(Math.random() * 10000)}`;
        const validCategories = p.cat.filter(Boolean);
        skuCounter++;

        const variantData = p.attrConfig
          ? p.attrConfig.variants.map((v, vi) => ({ ...v, sku: `SKU-${skuCounter}-${vi}`, price: 0 }))
          : [];

        productsToCreate.push({
          name:             uniqueName,
          slug:             slugify(uniqueName, { lower: true, strict: true }),
          description:      `High-quality ${p.name} (${edition} edition) engineered for professional clinical and home use. Meets international safety standards for reliable daily performance.`,
          shortDescription: p.short || `Premium ${p.name} in ${edition} grade — trusted by healthcare professionals.`,
          brand:            brandIds[p.brand],
          categories:       validCategories,
          vendor:           vendor._id,
          regularPrice:     Math.floor(Math.random() * 5000) + 500,
          specialOfferPrice:Math.floor(Math.random() * 400) + 100,
          stock:            Math.floor(Math.random() * 100) + 10,
          sku:              `SKU-${skuCounter}`,
          status:           'active',
          approvalStatus:   'approved',
          images:           p.imgs,
          sizes:            p.sizes || [],
          attributeGroups:  p.attrConfig ? p.attrConfig.attributeGroups : [],
          variants:         variantData,
          hasVariantImages: p.attrConfig ? p.attrConfig.hasVariantImages : false,
          isDraft:          false
        });
      });
    });

    console.log(`Inserting ${productsToCreate.length} products...`);
    await Product.insertMany(productsToCreate);

    console.log('\nSeeding complete! Products now include:');
    console.log('  ✔ Surgical  — Blade sizes, crutch heights, glove/brace sizes, sterilizer capacity, mask types');
    console.log('  ✔ Dental    — Forceps #, mirror size, implant diameter, composite shade, sensor size, gel volume');
    console.log('  ✔ Diagnostics — BP cuff sizes, nebulizer types, O₂ flow rates, CPAP pressure ranges');
    console.log('  ✔ Skincare  — Volumes, patch sizes, kit types');
    console.log('  ✔ Multiple images per product + variant-specific images');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding products:', error);
    process.exit(1);
  }
};

seedProducts();
