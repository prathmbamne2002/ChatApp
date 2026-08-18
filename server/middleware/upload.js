const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('../config/cloudinary');

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'mern-chat-app', // Cloudinary folder name
    allowedFormats: ['jpg', 'png', 'jpeg', 'webp'],
  },
});

// Create the multer instance
const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  }
});

module.exports = upload;
