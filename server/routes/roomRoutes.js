const express = require('express');
const { 
  createRoom, 
  getRooms, 
  getRoomById, 
  joinRoom, 
  extendRoom,
  getOrCreateDM,
  getDMs
} = require('../controllers/roomController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// DM routes must come before /:id routes
router.get('/dms', protect, getDMs);
router.post('/dm/:userId', protect, getOrCreateDM);

// Apply protect middleware to all room routes
router.use(protect);

router.route('/')
  .post(createRoom)
  .get(getRooms);

router.get('/:id', getRoomById);
router.post('/:id/join', joinRoom);
router.put('/:id/extend', extendRoom);

module.exports = router;
