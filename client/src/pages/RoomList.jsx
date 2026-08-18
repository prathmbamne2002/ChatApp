import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import CreateRoomModal from '../components/rooms/CreateRoomModal';
import { LogOut, Plus, MessageCircle, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ProfileModal from '../components/profile/ProfileModal';
import { toast } from 'react-hot-toast';

const RoomList = () => {
  const [rooms, setRooms] = useState([]);
  const [dms, setDms] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [location, setLocation] = useState(null);
  const [locationError, setLocationError] = useState('');
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { longitude, latitude } = position.coords;
          setLocation({ longitude, latitude });
          fetchRooms(longitude, latitude);
        },
        (error) => {
          console.error('Error obtaining location', error);
          setLocationError('Location access is required to view local chat rooms. Please enable location permissions.');
          setLoading(false);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } else {
      setLocationError('Geolocation is not supported by your browser.');
      setLoading(false);
    }
    
    fetchDMs();
  }, []);

  const fetchDMs = async () => {
    try {
      const { data } = await api.get('/rooms/dms');
      setDms(data);
    } catch (error) {
      console.error('Failed to fetch DMs', error);
    }
  };

  const fetchRooms = async (lng, lat) => {
    try {
      const { data } = await api.get(`/rooms?lng=${lng}&lat=${lat}`);
      setRooms(data);
    } catch (error) {
      console.error('Failed to fetch rooms', error);
      setLocationError(error.response?.data?.message || 'Failed to fetch rooms');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = async (roomId) => {
    try {
      await api.post(`/rooms/${roomId}/join`);
      navigate(`/rooms/${roomId}`);
    } catch (error) {
      console.error('Failed to join room', error);
      toast.error('Failed to join room');
    }
  };

  const handleRoomCreated = (newRoom) => {
    setRooms([newRoom, ...rooms]);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="p-4 bg-white shadow-sm flex justify-between items-center">
        <h1 className="text-2xl font-bold text-blue-600 flex items-center gap-2">
          <MessageCircle /> GeoChat
        </h1>
        <div className="flex items-center space-x-4">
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
          <button 
            onClick={handleLogout}
            className="flex items-center gap-1 px-3 py-1.5 text-sm text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
          >
            <LogOut size={16} /> Logout
          </button>
        </div>
      </nav>

      <main className="p-6 max-w-5xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-semibold text-gray-800">Public Rooms</h2>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1 px-4 py-2 text-white bg-blue-600 rounded-lg shadow hover:bg-blue-700 transition-colors"
          >
            <Plus size={20} /> New Room
          </button>
        </div>

        {loading ? (
          <div className="text-center text-gray-500 mt-10">Acquiring location and loading rooms...</div>
        ) : locationError ? (
          <div className="text-center text-red-600 mt-10 p-8 bg-red-50 rounded-lg shadow-sm border border-red-200">
            {locationError}
          </div>
        ) : rooms.length === 0 ? (
          <div className="text-center text-gray-500 mt-10 p-8 bg-white rounded-lg shadow-sm">
            No public rooms available right now. Be the first to create one!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {rooms.map(room => (
              <div key={room._id} className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex flex-col justify-between">
                <div>
                  <h3 className="text-lg font-bold text-gray-800 truncate">{room.name}</h3>
                  <p className="text-sm text-gray-500 mt-1">
                    Created by {room.creatorId?.username || 'Unknown'}
                  </p>
                </div>
                <button 
                  onClick={() => handleJoinRoom(room._id)}
                  className="mt-4 w-full py-2 bg-gray-100 text-blue-600 font-medium rounded hover:bg-blue-50 transition-colors"
                >
                  Join Room
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Direct Messages Section */}
        <div className="flex justify-between items-center mb-6 pt-6 border-t border-gray-200">
          <h2 className="text-2xl font-semibold text-gray-800">Direct Messages</h2>
        </div>
        
        {dms.length === 0 ? (
          <div className="text-center text-gray-500 mt-4 p-8 bg-white rounded-lg shadow-sm">
            No direct messages yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {dms.map(dm => {
              const otherUser = dm.participants?.find(p => p._id !== user._id);
              return (
                <div key={dm._id} className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {otherUser?.avatar ? (
                      <img src={otherUser.avatar} alt="avatar" className="w-10 h-10 rounded-full object-cover" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 uppercase font-bold">
                        {otherUser?.username?.[0] || '?'}
                      </div>
                    )}
                    <div>
                      <h3 className="text-lg font-bold text-gray-800 truncate">@{otherUser?.username || 'Unknown'}</h3>
                    </div>
                  </div>
                  <button 
                    onClick={() => handleJoinRoom(dm._id)}
                    className="px-4 py-2 bg-gray-100 text-blue-600 font-medium rounded hover:bg-blue-50 transition-colors"
                  >
                    Chat
                  </button>
                </div>
              );
            })}
          </div>
        )}

      </main>

      <CreateRoomModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)}
        onRoomCreated={handleRoomCreated}
        location={location}
      />
      <ProfileModal 
        isOpen={isProfileModalOpen} 
        onClose={() => setIsProfileModalOpen(false)} 
      />
    </div>
  );
};

export default RoomList;
