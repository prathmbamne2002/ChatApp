import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import MessageList from '../components/chat/MessageList';
import MessageInput from '../components/chat/MessageInput';
import ProfileModal from '../components/profile/ProfileModal';
import { ArrowLeft, Clock, Plus, User as UserIcon } from 'lucide-react';
import { toast } from 'react-hot-toast';

const RoomPage = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { socket } = useSocket();
  const { user } = useAuth();
  
  const [messages, setMessages] = useState([]);
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeLeft, setTimeLeft] = useState('');
  const [typingUsers, setTypingUsers] = useState({});
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [replyingToMessage, setReplyingToMessage] = useState(null);

  useEffect(() => {
    fetchRoomDetails();
    fetchMessages();
  }, [roomId]);

  useEffect(() => {
    if (socket && roomId) {
      socket.emit('joinRoom', { roomId });

      const handleNewMessage = (message) => {
        setMessages((prev) => [...prev, message]);
        // Also remove them from typing if they send a message
        if (message.senderId?._id) {
          setTypingUsers(prev => {
            const newTyping = { ...prev };
            delete newTyping[message.senderId._id];
            return newTyping;
          });
        }
      };

      const handleUserTyping = ({ userId, username }) => {
        setTypingUsers(prev => ({ ...prev, [userId]: username }));
      };

      const handleUserStoppedTyping = ({ userId }) => {
        setTypingUsers(prev => {
          const newTyping = { ...prev };
          delete newTyping[userId];
          return newTyping;
        });
      };

      const handleMessageReaction = ({ messageId, reactions }) => {
        setMessages(prev => prev.map(msg => 
          msg._id === messageId ? { ...msg, reactions } : msg
        ));
      };

      socket.on('newMessage', handleNewMessage);
      socket.on('userTyping', handleUserTyping);
      socket.on('userStoppedTyping', handleUserStoppedTyping);
      socket.on('messageReaction', handleMessageReaction);
      socket.on('error', (err) => console.error('Socket error:', err));

      return () => {
        socket.off('newMessage', handleNewMessage);
        socket.off('userTyping', handleUserTyping);
        socket.off('userStoppedTyping', handleUserStoppedTyping);
        socket.off('messageReaction', handleMessageReaction);
        socket.off('error');
      };
    }
  }, [socket, roomId]);

  // Timer logic
  useEffect(() => {
    if (!room?.expiresAt) return;

    const interval = setInterval(() => {
      const now = new Date().getTime();
      const expiration = new Date(room.expiresAt).getTime();
      const distance = expiration - now;

      if (distance < 0) {
        clearInterval(interval);
        setTimeLeft('Expired');
        return;
      }

      const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);

      setTimeLeft(`${hours}h ${minutes}m ${seconds}s`);
    }, 1000);

    return () => clearInterval(interval);
  }, [room?.expiresAt]);

  const fetchRoomDetails = async () => {
    try {
      const { data } = await api.get(`/rooms/${roomId}`);
      setRoom(data);
    } catch (error) {
      console.error('Failed to fetch room details', error);
      setRoom({ name: 'Chat Room' }); // fallback
    }
  };

  const fetchMessages = async () => {
    try {
      const { data } = await api.get(`/messages/${roomId}`);
      setMessages(data);
    } catch (error) {
      console.error('Failed to fetch messages', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = (content, replyTo = null) => {
    if (socket && roomId && content.trim()) {
      socket.emit('sendMessage', { roomId, content, replyTo });
      setReplyingToMessage(null);
    }
  };

  const handleExtendRoom = async () => {
    try {
      const { data } = await api.put(`/rooms/${roomId}/extend`);
      setRoom(prev => ({
        ...prev,
        expiresAt: data.expiresAt,
        extensionCount: data.extensionCount
      }));
    } catch (error) {
      console.error('Failed to extend room', error);
      toast.error(error.response?.data?.message || 'Failed to extend room');
    }
  };

  const isCreator = room?.creatorId?._id === user?._id;
  const canExtend = isCreator && room?.extensionCount < 3;

  const handleSendImage = async (file) => {
    if (!socket || !roomId) return;
    
    const formData = new FormData();
    formData.append('image', file);
    
    try {
      const { data } = await api.post(`/messages/${roomId}/image`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      // Broadcast the newly created message to others in the room. 
      // The server uses io.to().emit() which sends it back to us too, 
      // so we don't need to manually update local state.
      socket.emit('forwardMessage', data);
    } catch (error) {
      console.error('Failed to upload image:', error);
      toast.error('Failed to upload image');
    }
  };

  const handleTyping = () => {
    if (socket && roomId) {
      socket.emit('typing', { roomId });
    }
  };

  const handleStopTyping = () => {
    if (socket && roomId) {
      socket.emit('stopTyping', { roomId });
    }
  };

  const typingUserNames = Object.values(typingUsers);
  const typingIndicator = typingUserNames.length > 0
    ? (typingUserNames.length > 3 
        ? 'Several people are typing...' 
        : `${typingUserNames.join(', ')} ${typingUserNames.length === 1 ? 'is' : 'are'} typing...`)
    : null;

  const handleUserClick = async (targetUserId) => {
    try {
      const { data } = await api.post(`/rooms/dm/${targetUserId}`);
      // Navigate to the DM room
      navigate(`/rooms/${data._id}`);
    } catch (error) {
      console.error('Failed to create/join DM', error);
      toast.error('Failed to start direct message');
    }
  };

  const roomName = room?.isDM 
    ? room.participants?.find(p => p._id !== user?._id)?.username 
    : room?.name;

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <header className="flex items-center justify-between p-4 bg-white border-b shadow-sm">
        <div className="flex items-center space-x-3">
          <button 
            onClick={() => navigate('/')}
            className="p-2 text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              {roomName || 'Loading...'}
              {timeLeft && !room?.isDM && (
                <span className={`text-xs px-2 py-1 rounded-full flex items-center gap-1 ${timeLeft === 'Expired' ? 'bg-red-100 text-red-600' : 'bg-orange-100 text-orange-600'}`}>
                  <Clock size={12} /> {timeLeft}
                </span>
              )}
              {room?.isDM && (
                 <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-600 font-medium">Direct Message</span>
              )}
            </h2>
            <p className="text-xs text-green-500 font-medium">Connected</p>
          </div>
        </div>
        <div className="flex items-center space-x-4">
          {canExtend && !room?.isDM && (
            <button 
              onClick={handleExtendRoom}
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-600 border border-blue-200 rounded hover:bg-blue-50 transition-colors"
            >
              <Plus size={14} /> Extend (+1h)
            </button>
          )}
          <div className="flex flex-col items-end">
            <button 
              onClick={() => setIsProfileModalOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 text-gray-700 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors"
            >
              {user?.avatar ? (
                <img src={user.avatar} alt="Avatar" className="w-6 h-6 rounded-full object-cover" />
              ) : (
                <UserIcon size={16} />
              )}
              <span className="text-sm font-medium">@{user?.username}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Chat Area */}
      {loading ? (
        <div className="flex-1 flex items-center justify-center text-gray-500">
          Loading messages...
        </div>
      ) : (
        <>
          <MessageList 
            messages={messages} 
            currentUser={user} 
            onReply={(msg) => setReplyingToMessage(msg)}
            onReact={(messageId, emoji) => {
              if (socket) socket.emit('addReaction', { roomId, messageId, emoji });
            }}
            onRemoveReact={(messageId, emoji) => {
              if (socket) socket.emit('removeReaction', { roomId, messageId, emoji });
            }}
            onUserClick={handleUserClick}
          />
          
          {typingIndicator && (
            <div className="px-4 py-1 text-sm italic text-gray-500 bg-gray-50">
              {typingIndicator}
            </div>
          )}

          <MessageInput 
            onSendMessage={handleSendMessage} 
            onSendImage={handleSendImage}
            onTyping={handleTyping}
            onStopTyping={handleStopTyping}
            replyingToMessage={replyingToMessage}
            onCancelReply={() => setReplyingToMessage(null)}
          />
        </>
      )}

      <ProfileModal 
        isOpen={isProfileModalOpen} 
        onClose={() => setIsProfileModalOpen(false)} 
      />
    </div>
  );
};

export default RoomPage;
