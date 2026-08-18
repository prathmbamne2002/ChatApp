const Room = require('../models/Room');
const RoomMembership = require('../models/RoomMembership');

// @desc    Create a new room
// @route   POST /api/rooms
// @access  Private
const createRoom = async (req, res, next) => {
  try {
    const { name, type, longitude, latitude, radius } = req.body;

    if ((!longitude || !latitude) && type !== 'private') {
      res.status(400);
      throw new Error('Location (longitude and latitude) is required for public rooms');
    }

    // Calculate expiresAt (2 hours from now)
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 2);


    const room = await Room.create({
      name,
      type: type || 'public',
      creatorId: req.user._id,
      location: {
        type: 'Point',
        coordinates: [parseFloat(longitude), parseFloat(latitude)]
      },
      radius: radius ? parseInt(radius) : 500,
      expiresAt
    });

    // Automatically make the creator a member
    await RoomMembership.create({
      roomId: room._id,
      userId: req.user._id,
      role: 'creator'
    });

    res.status(201).json(room);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all active public rooms
// @route   GET /api/rooms
// @access  Private
const getRooms = async (req, res, next) => {
  try {
    const { lng, lat } = req.query;

    if (!lng || !lat) {
      res.status(400);
      throw new Error('User location (lng, lat) is required to fetch rooms');
    }

    // Use $geoNear to calculate distance from the user's location
    // and match rooms where the calculated distance is <= the room's radius
    const rooms = await Room.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
          distanceField: 'distance', // calculates distance in meters
          spherical: true
        }
      },
      {
        $match: {
          type: 'public',
          isActive: true,
          $expr: { $lte: ['$distance', '$radius'] }
        }
      },
      {
        $sort: { createdAt: -1 }
      }
    ]);

    // Populate the creatorId field
    await Room.populate(rooms, { path: 'creatorId', select: 'username avatar' });

    res.json(rooms);
  } catch (error) {
    next(error);
  }
};

// @desc    Get single room
// @route   GET /api/rooms/:id
// @access  Private
const getRoomById = async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id)
      .populate('creatorId', 'username')
      .populate('participants', 'username avatar');
    if (!room) {
      res.status(404);
      throw new Error('Room not found');
    }
    res.json(room);
  } catch (error) {
    next(error);
  }
};

// @desc    Join a room
// @route   POST /api/rooms/:id/join
// @access  Private
const joinRoom = async (req, res, next) => {
  try {
    const roomId = req.params.id;
    const room = await Room.findById(roomId);

    if (!room || !room.isActive) {
      res.status(404);
      throw new Error('Room not found or inactive');
    }

    // Check if membership already exists
    const existingMembership = await RoomMembership.findOne({
      roomId,
      userId: req.user._id
    });

    if (!existingMembership) {
      await RoomMembership.create({
        roomId,
        userId: req.user._id,
        role: 'member'
      });
    }

    res.json({ message: 'Joined room successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Extend room expiration time
// @route   PUT /api/rooms/:id/extend
// @access  Private
const extendRoom = async (req, res, next) => {
  try {
    const roomId = req.params.id;
    const room = await Room.findById(roomId);

    if (!room || !room.isActive) {
      res.status(404);
      throw new Error('Room not found or inactive');
    }

    // Check if the user is the creator
    if (room.creatorId.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Only the room creator can extend the room');
    }

    // Check extension count limit
    if (room.extensionCount >= 3) {
      res.status(400);
      throw new Error('Maximum room extensions (3) reached');
    }

    // Extend by 1 hour
    const newExpiresAt = new Date(room.expiresAt);
    newExpiresAt.setHours(newExpiresAt.getHours() + 1);

    room.expiresAt = newExpiresAt;
    room.extensionCount += 1;
    await room.save();

    res.json({
      message: 'Room extended successfully',
      expiresAt: room.expiresAt,
      extensionCount: room.extensionCount
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get or create a Direct Message room with another user
// @route   POST /api/rooms/dm/:userId
// @access  Private
const getOrCreateDM = async (req, res, next) => {
  try {
    const targetUserId = req.params.userId;
    const currentUserId = req.user._id;

    if (targetUserId === currentUserId.toString()) {
      res.status(400);
      throw new Error('Cannot create a DM with yourself');
    }

    // 1. Check if DM already exists between these two users
    let room = await Room.findOne({
      isDM: true,
      participants: { $all: [currentUserId, targetUserId] }
    }).populate('participants', 'username avatar');

    if (room) {
      return res.json(room);
    }

    // 2. If not, create a new DM room
    room = await Room.create({
      isDM: true,
      type: 'private',
      creatorId: currentUserId,
      participants: [currentUserId, targetUserId],
      // dummy location since it's a DM but schema might require something, or we made it optional
    });

    // Make both members of the room
    await RoomMembership.insertMany([
      { roomId: room._id, userId: currentUserId, role: 'member' },
      { roomId: room._id, userId: targetUserId, role: 'member' }
    ]);

    room = await Room.findById(room._id).populate('participants', 'username avatar');

    res.status(201).json(room);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all DMs for the current user
// @route   GET /api/rooms/dms
// @access  Private
const getDMs = async (req, res, next) => {
  try {
    const dms = await Room.find({
      isDM: true,
      participants: req.user._id
    })
    .populate('participants', 'username avatar')
    .sort({ updatedAt: -1 });

    res.json(dms);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createRoom,
  getRooms,
  getRoomById,
  joinRoom,
  extendRoom,
  getOrCreateDM,
  getDMs
};
