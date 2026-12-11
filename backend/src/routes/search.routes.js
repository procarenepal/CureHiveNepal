const express = require('express');
const multer = require('multer');
const { searchAll, searchImage } = require('../controllers/search.controller');

const router = express.Router();

// Mock upload configuration (store in memory for mock)
const upload = multer({ storage: multer.memoryStorage() });

/**
 * @route GET /api/search
 * @description Search across products, brands, and categories
 * @access Public
 */
router.get('/', searchAll);

/**
 * @route POST /api/search/image
 * @description Search products by image (Mock)
 * @access Public
 */
router.post('/image', upload.single('image'), searchImage);

module.exports = router;
