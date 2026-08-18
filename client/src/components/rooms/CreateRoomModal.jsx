import React, { useState } from 'react';
import api from '../../services/api';
import { toast } from 'react-hot-toast';

const CreateRoomModal = ({ isOpen, onClose, onRoomCreated, location }) => {
  const [name, setName] = useState('');
  const [radius, setRadius] = useState(500); // default 500m
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    if (!location) {
      toast.error('Your location is unknown. Please allow location access to create a room.');
      setLoading(false);
      return;
    }

    try {
      const payload = {
        name,
        type: 'public',
        longitude: location.longitude,
        latitude: location.latitude,
        radius
      };
      
      const { data } = await api.post('/rooms', payload);
      onRoomCreated(data);
      toast.success('Room created successfully!');
      setName('');
      setRadius(500);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create room');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-md p-6 bg-white rounded-lg shadow-xl">
        <h2 className="mb-4 text-xl font-bold">Create a new Room</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Room Name</label>
            <input 
              type="text" 
              required
              maxLength={50}
              className="w-full px-3 py-2 mt-1 border rounded-md focus:outline-none focus:ring focus:border-blue-300"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Local Chat"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Room Radius: {radius >= 1000 ? `${(radius / 1000).toFixed(1)} km` : `${radius} m`}
            </label>
            <input 
              type="range"
              min="100"
              max="1500"
              step="100"
              value={radius}
              onChange={(e) => setRadius(parseInt(e.target.value))}
              className="w-full mt-2"
            />
            <div className="flex justify-between text-xs text-gray-500">
              <span>100m</span>
              <span>1.5km</span>
            </div>
          </div>
          <div className="flex justify-end space-x-3">
            <button 
              type="button" 
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-200 rounded hover:bg-gray-300"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={loading}
              className="px-4 py-2 text-white bg-blue-600 rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateRoomModal;
