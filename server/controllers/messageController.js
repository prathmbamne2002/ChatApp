const Message = require('../models/Message');
const RoomMembership = require('../models/RoomMembership');

// @desc    Get messages for a room
// @route   GET /api/messages/:roomId
// @access  Private
const getMessages = async (req, res, next) => {
  try {
    const { roomId } = req.params;

    // Check if user is a member of the room
    const membership = await RoomMembership.findOne({
      roomId,
      userId: req.user._id
    });

    if (!membership) {
      res.status(403);
      throw new Error('Not authorized to view messages in this room');
    }

    // Fetch messages (paginated - simplistic for now)
    const limit = parseInt(req.query.limit) || 50;
    const messages = await Message.find({ roomId })
      .populate('senderId', 'username avatar')
      .sort({ createdAt: -1 })
      .limit(limit);

    // Return messages in chronological order
    res.json(messages.reverse());
  } catch (error) {
    next(error);
  }
};

// @desc    Upload an image message
// @route   POST /api/messages/:roomId/image
// @access  Private
const uploadImage = async (req, res, next) => {
  try {
    const { roomId } = req.params;

    // Check if user is a member of the room
    const membership = await RoomMembership.findOne({
      roomId,
      userId: req.user._id
    });

    if (!membership) {
      res.status(403);
      throw new Error('Not authorized to send messages in this room');
    }

    if (!req.file) {
      res.status(400);
      throw new Error('No image file provided');
    }

    // Create the message
    const message = await Message.create({
      roomId,
      senderId: req.user._id,
      type: 'image',
      fileUrl: req.file.path // Cloudinary stores the URL here
    });

    // Populate sender info before returning
    const populatedMessage = await Message.findById(message._id).populate('senderId', 'username avatar');

    res.status(201).json(populatedMessage);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMessages,
  uploadImage
};
