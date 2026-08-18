const mongoose = require('mongoose');

const roomMembershipSchema = new mongoose.Schema(
  {
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['creator', 'member'],
      default: 'member'
    }
  },
  { timestamps: true }
);

// Prevent duplicate memberships
roomMembershipSchema.index({ roomId: 1, userId: 1 }, { unique: true });

const RoomMembership = mongoose.model('RoomMembership', roomMembershipSchema);
module.exports = RoomMembership;
