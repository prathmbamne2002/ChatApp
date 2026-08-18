const Message = require('../models/Message');
const RoomMembership = require('../models/RoomMembership');

const chatSocket = (io) => {
  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.user.username} (${socket.id})`);

    // Join a room
    socket.on('joinRoom', async ({ roomId }) => {
      try {
        // Verify membership (optional, but good for security)
        const membership = await RoomMembership.findOne({
          roomId,
          userId: socket.user._id
        });

        if (membership) {
          socket.join(roomId);
          console.log(`User ${socket.user.username} joined room ${roomId}`);
          // We could emit a presence event here later
        } else {
          socket.emit('error', { message: 'Not a member of this room' });
        }
      } catch (error) {
        console.error('Error joining room:', error);
      }
    });

    // Handle incoming messages
    socket.on('sendMessage', async ({ roomId, content, replyTo }) => {
      try {
        // 1. Save to DB first
        const message = await Message.create({
          roomId,
          senderId: socket.user._id,
          content,
          type: 'text',
          replyTo
        });

        // Populate sender info and replyTo
        await message.populate('senderId', 'username avatar');
        if (replyTo) {
          await message.populate({
            path: 'replyTo',
            select: 'content senderId type fileUrl',
            populate: { path: 'senderId', select: 'username avatar' }
          });
        }

        // 2. Broadcast to everyone in the room (including sender)
        io.to(roomId).emit('newMessage', message);
      } catch (error) {
        console.error('Error sending message:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Handle forwarding of messages created via API (like image uploads)
    socket.on('forwardMessage', (message) => {
      // Just broadcast it to the room
      if (message && message.roomId) {
        io.to(message.roomId).emit('newMessage', message);
      }
    });

    socket.on('typing', ({ roomId }) => {
      socket.to(roomId).emit('userTyping', {
        userId: socket.user._id,
        username: socket.user.username
      });
    });

    socket.on('stopTyping', ({ roomId }) => {
      socket.to(roomId).emit('userStoppedTyping', {
        userId: socket.user._id
      });
    });

    // Handle reactions
    socket.on('addReaction', async ({ roomId, messageId, emoji }) => {
      try {
        const message = await Message.findById(messageId);
        if (!message) return;

        const reactionIndex = message.reactions.findIndex(r => r.emoji === emoji);
        if (reactionIndex > -1) {
          if (!message.reactions[reactionIndex].users.includes(socket.user._id)) {
            message.reactions[reactionIndex].users.push(socket.user._id);
          }
        } else {
          message.reactions.push({ emoji, users: [socket.user._id] });
        }
        await message.save();

        io.to(roomId).emit('messageReaction', {
          messageId,
          reactions: message.reactions
        });
      } catch (error) {
        console.error('Error adding reaction:', error);
      }
    });

    socket.on('removeReaction', async ({ roomId, messageId, emoji }) => {
      try {
        const message = await Message.findById(messageId);
        if (!message) return;

        const reactionIndex = message.reactions.findIndex(r => r.emoji === emoji);
        if (reactionIndex > -1) {
          message.reactions[reactionIndex].users = message.reactions[reactionIndex].users.filter(
            id => id.toString() !== socket.user._id.toString()
          );
          if (message.reactions[reactionIndex].users.length === 0) {
            message.reactions.splice(reactionIndex, 1);
          }
          await message.save();

          io.to(roomId).emit('messageReaction', {
            messageId,
            reactions: message.reactions
          });
        }
      } catch (error) {
        console.error('Error removing reaction:', error);
      }
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.user.username}`);
    });
  });
};

module.exports = chatSocket;
