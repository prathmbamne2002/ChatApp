import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Paperclip } from 'lucide-react';
import { toast } from 'react-hot-toast';

const MessageInput = ({ onSendMessage, onSendImage, onTyping, onStopTyping, replyingToMessage, onCancelReply }) => {
  const [message, setMessage] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (message.trim()) {
      onSendMessage(message, replyingToMessage?._id);
      setMessage('');
      if (onCancelReply) onCancelReply();
      if (onStopTyping) onStopTyping();
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5MB');
      return;
    }

    try {
      setIsUploading(true);
      await onSendImage(file);
    } catch (error) {
      console.error(error);
    } finally {
      setIsUploading(false);
      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleInputChange = (e) => {
    setMessage(e.target.value);
    
    if (onTyping) {
      onTyping();
    }
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    typingTimeoutRef.current = setTimeout(() => {
      if (onStopTyping) {
        onStopTyping();
      }
    }, 2000);
  };

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div className="flex flex-col bg-white border-t">
      {replyingToMessage && (
        <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-b">
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-blue-600">
              Replying to {replyingToMessage.senderId?.username}
            </span>
            <span className="text-sm text-gray-600 truncate max-w-md">
              {replyingToMessage.type === 'image' ? '📸 Image' : replyingToMessage.content}
            </span>
          </div>
          <button 
            type="button" 
            onClick={onCancelReply}
            className="text-gray-400 hover:text-gray-600"
          >
            ×
          </button>
        </div>
      )}
      <form onSubmit={handleSubmit} className="p-4 flex gap-2 items-center relative">
        <input 
          type="file" 
          accept="image/png, image/jpeg, image/webp" 
          className="hidden" 
          ref={fileInputRef}
          onChange={handleFileChange}
        />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={isUploading}
        className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-colors disabled:opacity-50"
      >
        <Paperclip size={20} />
      </button>
      <input
        type="text"
        value={message}
        onChange={handleInputChange}
        placeholder={isUploading ? "Uploading image..." : "Type a message..."}
        disabled={isUploading}
        className="flex-1 px-4 py-2 border rounded-full focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100"
      />
      <button 
        type="submit"
        disabled={!message.trim() || isUploading}
        className="p-2.5 bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        <Send size={20} />
      </button>
      </form>
    </div>
  );
};

export default MessageInput;
