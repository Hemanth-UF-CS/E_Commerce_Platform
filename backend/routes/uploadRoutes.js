import crypto from 'crypto';
import express from 'express';
import multer from 'multer';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Extension comes from the validated MIME type, never from the client's
// filename, so uploads cannot pick their own name or path.
const ALLOWED_TYPES = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp'
};
const MAX_BYTES = 5 * 1024 * 1024;

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads'),
  filename: (req, file, cb) =>
    cb(null, `${crypto.randomUUID()}${ALLOWED_TYPES[file.mimetype]}`)
});

const fileFilter = (req, file, cb) => {
  if (ALLOWED_TYPES[file.mimetype]) return cb(null, true);
  const err = new Error('Only PNG, JPEG or WebP images are allowed');
  err.status = 400;
  cb(err);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_BYTES, files: 1 }
}).single('image');

router.post('/', protect, admin, (req, res) => {
  upload(req, res, err => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ message: err.message });
    }
    if (err) {
      return res.status(err.status || 500).json({ message: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    res.status(201).json({
      message: 'Image uploaded',
      imageUrl: `/uploads/${req.file.filename}`
    });
  });
});

export default router;
