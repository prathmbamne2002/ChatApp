const express = require('express');
const { getMessages, uploadImage } = require('../controllers/messageController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

router.use(protect);

router.get('/:roomId', getMessages);
router.post('/:roomId/image', upload.single('image'), uploadImage);

module.exports = router;
