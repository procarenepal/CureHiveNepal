const express = require('express');
const router = express.Router();
const clinicSetupPackageController = require('../controllers/clinicSetupPackage.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

// ====== PUBLIC/CLIENT-SIDE ROUTES ======
router.get('/', clinicSetupPackageController.getPackagesPublic);
router.get('/:id', clinicSetupPackageController.getPackageByIdPublic);

// ====== ADMIN-SIDE ROUTES ======
router.get('/admin/list', protect, authorize('admin'), clinicSetupPackageController.getPackagesAdmin);
router.post('/', protect, authorize('admin'), clinicSetupPackageController.createPackage);
router.put('/:id', protect, authorize('admin'), clinicSetupPackageController.updatePackage);
router.delete('/:id', protect, authorize('admin'), clinicSetupPackageController.deletePackage);

module.exports = router;
