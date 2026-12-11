const express = require('express');
const router = express.Router();
const {
  getPublicHomepageSettings,
  getPublicSeoSettings,
  getPublicContactSettings,
  getPublicBrandsPageSettings,
  getPublicClinicSetupSettings,
} = require('../controllers/settings.controller');

// Public routes
router.route('/homepage')
  .get(getPublicHomepageSettings);

// Public SEO settings
router.route('/seo')
  .get(getPublicSeoSettings);

// Public contact settings
router.route('/contact')
  .get(getPublicContactSettings);

// Public brands page settings
router.route('/brands-page')
  .get(getPublicBrandsPageSettings);

// Public clinic setup page settings
router.route('/clinic-setup')
  .get(getPublicClinicSetupSettings);

module.exports = router;