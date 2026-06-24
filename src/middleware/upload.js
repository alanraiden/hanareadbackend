const { upload, cloudinaryReady } = require('../config/cloudinary');

function handleUpload(req, res, next) {
  upload.single('cover')(req, res, (err) => {
    if (err) return res.status(400).json({ error: 'Upload failed: ' + err.message });
    if (!cloudinaryReady) req.file = null; // discard in-memory buffer
    next();
  });
}

module.exports = { handleUpload };
