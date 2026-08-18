const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      maxlength: [50, 'Room name cannot be more than 50 characters']
    },
    description: {
      type: String,
      maxlength: 200
    },
    isDM: {
      type: Boolean,
      default: false
    },
    participants: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    type: {
      type: String,
      enum: ['public', 'private'],
      default: 'public'
    },
    creatorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    isActive: {
      type: Boolean,
      default: true
    },
    location: {
      type: {
        type: String,
        enum: ['Point']
      },
      coordinates: {
        type: [Number] // [longitude, latitude]
      }
    },
    radius: {
      type: Number, // radius in meters
      min: 100,
      max: 1500,
      default: 500
    },
    expiresAt: {
      type: Date
    },
    extensionCount: {
      type: Number,
      default: 0,
      max: 3
    }
  },
  { timestamps: true }
);

roomSchema.index({ location: '2dsphere' });

const Room = mongoose.model('Room', roomSchema);
module.exports = Room;
