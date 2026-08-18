const cloudinary = require('cloudinary').v2;

// The cloudinary library automatically picks up the CLOUDINARY_URL from the .env file.
// We just need to ensure the library is configured or instantiated if needed.
// By default, it configures itself if CLOUDINARY_URL is present in process.env.
// So we can just export it.

module.exports = cloudinary;
