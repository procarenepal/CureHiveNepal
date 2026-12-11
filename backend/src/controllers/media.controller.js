const multer = require('multer');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');
const Media = require('../models/media.model');

// Define resize presets
const RESIZE_PRESETS = {
  original: null,
  product: { width: 800, height: 800 },
  thumbnail: { width: 300, height: 300 }
};

// Uploaded images are automatically compressed to roughly this size
const TARGET_IMAGE_BYTES = 100 * 1024; // 100KB
const MIN_JPEG_QUALITY = 25;

// Ensure upload directory exists
const ensureUploadDirectory = () => {
  const uploadDir = path.join(__dirname, '../../public/uploads');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  return uploadDir;
};

// Configure multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    try {
      const uploadDir = ensureUploadDirectory();
      console.log('Upload directory:', uploadDir);
      cb(null, uploadDir);
    } catch (error) {
      console.error('Error ensuring upload directory:', error);
      cb(error);
    }
  },
  filename: (req, file, cb) => {
    // Sanitize filename to prevent path traversal
    const sanitizedFilename = path.basename(file.originalname).replace(/[^a-zA-Z0-9.-]/g, '_');
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const filename = `${uniqueSuffix}-${sanitizedFilename}`;
    console.log('Generated filename:', filename); // Debug log
    cb(null, filename);
  }
});

// File filter
const fileFilter = (req, file, cb) => {
  // Accept images, videos, and documents
  const allowedTypes = [
    'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif',
    'video/mp4', 'video/mpeg', 'video/quicktime',
    'application/pdf', 'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

// Resizes (if requested) and compresses an uploaded image down toward
// TARGET_IMAGE_BYTES, stepping quality down until it fits or the quality
// floor is hit. Images with transparency go to WebP (keeps the alpha
// channel); everything else goes to JPEG. Returns the path/size/mimetype
// of the resulting file.
const processImage = async (file, size) => {
  const metadata = await sharp(file.path).metadata();
  const hasAlpha = !!metadata.hasAlpha;
  const useWebp = hasAlpha;

  const ext = path.extname(file.path);
  const suffix = size ? `_${size.width}x${size.height}` : '_compressed';
  const outputPath = `${file.path.replace(ext, '')}${suffix}.${useWebp ? 'webp' : 'jpg'}`;

  let quality = 85;
  let buffer;

  for (let attempt = 0; attempt < 6; attempt++) {
    let pipeline = sharp(file.path);
    if (size) {
      pipeline = pipeline.resize(size.width, size.height, {
        fit: 'contain',
        background: { r: 255, g: 255, b: 255, alpha: 1 }
      });
    }

    buffer = useWebp
      ? await pipeline.webp({ quality }).toBuffer()
      : await pipeline.jpeg({ quality, mozjpeg: true }).toBuffer();

    if (buffer.length <= TARGET_IMAGE_BYTES || quality <= MIN_JPEG_QUALITY) break;
    quality -= 12;
  }

  await fs.promises.writeFile(outputPath, buffer);

  return {
    path: outputPath,
    size: buffer.length,
    mimetype: useWebp ? 'image/webp' : 'image/jpeg'
  };
};

// @desc    Upload media files
// @route   POST /api/media/upload
// @access  Private
const uploadMedia = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No files uploaded'
      });
    }

    const resizeOption = req.body.resize || 'original';
    if (!RESIZE_PRESETS.hasOwnProperty(resizeOption)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid resize option'
      });
    }

    const mediaItems = await Promise.all(
      req.files.map(async (file) => {
        let finalPath = file.path;
        let finalSize = file.size;
        let finalType = file.mimetype;

        // Images are always resized (if requested) and compressed toward
        // TARGET_IMAGE_BYTES; other file types (video/pdf/doc/excel) pass through untouched.
        if (file.mimetype.startsWith('image/')) {
          const processed = await processImage(file, RESIZE_PRESETS[resizeOption]);
          finalPath = processed.path;
          finalSize = processed.size;
          finalType = processed.mimetype;
        }

        // Store URL path relative to the frontend public directory
        const url = `/uploads/${path.basename(finalPath)}`;

        const media = await Media.create({
          name: file.originalname,
          type: finalType,
          size: finalSize,
          url: url,
          createdBy: req.user.id,
          resizeOption: resizeOption
        });

        // Delete the original upload if we wrote out a separate processed file
        if (finalPath !== file.path) {
          fs.unlinkSync(file.path);
        }

        return media;
      })
    );

    res.status(201).json({
      success: true,
      data: mediaItems
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Get media items - paginated when page/limit are passed
//          (used by the admin Media Library page), otherwise returns
//          the full list unpaginated (used by the media picker modal
//          elsewhere in the admin, which needs every item to choose from).
// @route   GET /api/media
// @access  Private
const getMedia = async (req, res) => {
  try {
    const { page, limit } = req.query;

    if (!page && !limit) {
      const media = await Media.find().sort({ createdAt: -1 });
      return res.status(200).json({
        success: true,
        media
      });
    }

    const pageNum = Math.max(parseInt(page) || 1, 1);
    const limitNum = Math.max(parseInt(limit) || 24, 1);
    const skip = (pageNum - 1) * limitNum;

    const [media, totalCount] = await Promise.all([
      Media.find().sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      Media.countDocuments()
    ]);

    res.status(200).json({
      success: true,
      media,
      currentPage: pageNum,
      totalPages: Math.max(Math.ceil(totalCount / limitNum), 1),
      totalCount
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
  }
};

// @desc    Delete media item
// @route   DELETE /api/media/:id
// @access  Private
const deleteMedia = async (req, res) => {
  try {
    const media = await Media.findById(req.params.id);

    if (!media) {
      return res.status(404).json({
        success: false,
        error: 'Media not found'
      });
    }

    // Check if user is authorized to delete
    if (media.createdBy.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to delete this media'
      });
    }

    // Delete file from storage using absolute path
    const filePath = path.join(__dirname, '../../public', media.url);
    console.log('Deleting file:', filePath); // Debug log

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await media.deleteOne();

    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
  }
};

module.exports = {
  upload,
  uploadMedia,
  getMedia,
  deleteMedia
};