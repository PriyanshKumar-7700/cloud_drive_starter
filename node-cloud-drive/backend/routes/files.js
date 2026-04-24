const express = require('express');
const multer = require('multer');
const File = require('../models/File');
const { uploadFileToS3, saveFileLocally, downloadFileFromS3, deleteFileFromS3 } = require('../utils/s3Utils');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

// Middleware to check auth
const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1] || req.session.token;
  if (!token) return res.status(401).json({ message: 'Unauthorized' });
  const decoded = require('../utils/jwtUtils').verifyToken(token);
  if (!decoded) return res.status(401).json({ message: 'Invalid token' });
  req.userId = decoded.userId;
  next();
};

// Upload file
router.post('/upload', authenticate, upload.single('file'), async (req, res) => {
  const file = req.file;
  if (!file) {
    return res.status(400).json({ message: 'No file provided' });
  }

  try {
    const s3Result = await uploadFileToS3(file, file.originalname);
    const newFile = await File.create({
      filename: file.originalname,
      size: file.size,
      s3_key: s3Result.Key,
      owner_id: req.userId
    });
    return res.json({ message: 'File uploaded', file: newFile });
  } catch (error) {
    console.warn('Upload failed after fallback attempt:', error.message || error);
    try {
      const localResult = await saveFileLocally(file, file.originalname);
      const newFile = await File.create({
        filename: file.originalname,
        size: file.size,
        s3_key: localResult.Key,
        owner_id: req.userId
      });
      return res.json({ message: 'File uploaded locally', file: newFile });
    } catch (localError) {
      console.error('Local fallback upload failed:', localError);
      return res.status(500).json({ message: 'Upload failed', error: localError.message || error.message });
    }
  }
});

// Get files
router.get('/', authenticate, async (req, res) => {
  try {
    const files = await File.findAll({ where: { owner_id: req.userId } });
    res.json(files);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Download file
router.get('/download/:id', authenticate, async (req, res) => {
  try {
    const file = await File.findByPk(req.params.id);
    if (!file || file.owner_id !== req.userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    const url = downloadFileFromS3(file.s3_key);
    res.json({ url });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete file
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const file = await File.findByPk(req.params.id);
    if (!file || file.owner_id !== req.userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    await deleteFileFromS3(file.s3_key);
    await file.destroy();
    res.json({ message: 'File deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;