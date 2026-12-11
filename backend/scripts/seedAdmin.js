require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/user.model');
const connectDB = require('../src/config/db');

const seedAdmin = async () => {
  try {
    await connectDB();

    // Check if admin already exists
    const adminExists = await User.findOne({ email: 'admin@curehivenepal.com' });
    if (adminExists) {
      console.log('Admin already exists!');
      process.exit(0);
    }

    const admin = new User({
      name: 'Super Admin',
      email: 'admin@curehivenepal.com',
      password: 'adminPassword123',
      role: 'admin',
      isEmailVerified: true,
      status: 'active'
    });

    await admin.save();
    console.log('Super Admin user created successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding admin:', error);
    process.exit(1);
  }
};

seedAdmin();



// node scripts/seedAdmin.js
