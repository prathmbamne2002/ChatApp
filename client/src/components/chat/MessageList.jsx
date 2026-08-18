import React, { useEffect, useRef, useState } from 'react';
import { format } from 'date-fns';
import { Reply, SmilePlus } from 'lucide-react';

const EMOJIS = ['👍', '❤️', '😂', '😮', '😢'];

const formatMessage = (content, currentUsername) => {
  if (!content) return null;
  // Match @username
  const mentionRegex = /(@\w+)/g;
  const parts = content.split(mentionRegex);
  
  return parts.map((part, index) => {
    if (part.match(mentionRegex)) {
      const isMe = part === `@${currentUsername}`;
      return (
        <span key={index} className={`font-semibold px-1 rounded ${isMe ? 'bg-yellow-200 text-yellow-800' : 'text-blue-200 bg-blue-800 bg-opacity-20'}`}>
          {part}
        </span>
      );
    }
    return part;
  });
};

const MessageList = ({ messages, currentUser, onReply, onReact, onRemoveReact, onUserClick }) => {
  const messagesEndRef = useRef(null);
  const [hoveredMessageId, setHoveredMessageId] = useState(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleReactionClick = (msg, emoji) => {
    const existingReact = msg.reactions?.find(r => r.emoji === emoji);
    if (existingReact && existingReact.users.includes(currentUser._id)) {
      onRemoveReact(msg._id, emoji);
    } else {
      onReact(msg._id, emoji);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-gray-50">
      {messages.length === 0 ? (
        <div className="text-center text-gray-400 mt-10">No messages yet. Say hi!</div>
      ) : (
        messages.map((msg, index) => {
          const isMe = msg.senderId?._id === currentUser?._id;

          return (
            <div 
              key={msg._id || index} 
              className={`flex w-full group relative ${isMe ? 'justify-end' : 'justify-start'}`}
              onMouseEnter={() => setHoveredMessageId(msg._id)}
              onMouseLeave={() => setHoveredMessageId(null)}
            >
              <div className={`flex max-w-[80%] ${isMe ? 'flex-row-reverse' : 'flex-row'} items-end gap-2`}>
                
                {/* Avatar */}
                <div className="flex-shrink-0 mb-1">
                  <button 
                    onClick={() => !isMe && onUserClick && onUserClick(msg.senderId?._id)}
                    className={`focus:outline-none ${!isMe ? 'cursor-pointer hover:opacity-80' : 'cursor-default'}`}
                  >
                    {msg.senderId?.avatar ? (
                      <img 
                        src={msg.senderId.avatar} 
                        alt="avatar" 
                        className="w-8 h-8 rounded-full object-cover border border-gray-200" 
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 text-xs uppercase font-bold">
                        {msg.senderId?.username?.[0] || '?'}
                      </div>
                    )}
                  </button>
                </div>

                {/* Message Content Area */}
                <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                  
                  {/* Sender Name & Time */}
                  <div className={`flex items-baseline space-x-2 mb-1 ${isMe ? 'flex-row-reverse space-x-reverse' : 'flex-row'}`}>
                    <span className="text-xs font-medium text-gray-600">
                      {isMe ? 'You' : msg.senderId?.username}
                    </span>
                    <span className="text-[10px] text-gray-400">
                      {msg.createdAt ? format(new Date(msg.createdAt), 'p') : ''}
                    </span>
                  </div>

                  {/* Reply Context */}
                  {msg.replyTo && (
                    <div className={`text-xs p-2 mb-1 rounded bg-gray-200 text-gray-600 truncate max-w-full opacity-80 ${isMe ? 'rounded-br-sm' : 'rounded-bl-sm'}`}>
                      <span className="font-semibold">{msg.replyTo.senderId?.username}:</span>{' '}
                      {msg.replyTo.type === 'image' ? '📸 Image' : msg.replyTo.content}
                    </div>
                  )}

                  {/* Bubble */}
                  <div className="relative">
                    {/* Hover Actions */}
                    {hoveredMessageId === msg._id && (
                      <div className={`absolute top-0 -translate-y-1/2 flex items-center gap-1 bg-white border shadow-sm rounded-full px-2 py-1 z-10 ${isMe ? 'right-full mr-2' : 'left-full ml-2'}`}>
                        {EMOJIS.map(emoji => (
                          <button 
                            key={emoji}
                            onClick={() => handleReactionClick(msg, emoji)}
                            className="hover:scale-125 transition-transform text-sm"
                          >
                            {emoji}
                          </button>
                        ))}
                        <div className="w-px h-4 bg-gray-200 mx-1"></div>
                        <button 
                          onClick={() => onReply(msg)}
                          className="text-gray-500 hover:text-blue-600"
                        >
                          <Reply size={14} />
                        </button>
                      </div>
                    )}

                    <div 
                      className={`px-4 py-2 rounded-2xl relative ${
                        isMe 
                          ? 'bg-blue-600 text-white rounded-br-sm' 
                          : 'bg-white text-gray-800 border border-gray-200 rounded-bl-sm shadow-sm'
                      } ${msg.type === 'image' ? 'p-1' : ''}`}
                    >
                      {msg.type === 'image' && msg.fileUrl ? (
                        <img src={msg.fileUrl} alt="Uploaded attachment" className="rounded-xl max-h-64 object-cover" />
                      ) : (
                        formatMessage(msg.content, currentUser?.username)
                      )}
                    </div>
                  </div>

                  {/* Reactions */}
                  {msg.reactions && msg.reactions.length > 0 && (
                    <div className={`flex flex-wrap gap-1 mt-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
                      {msg.reactions.map(react => (
                        <button 
                          key={react.emoji}
                          onClick={() => handleReactionClick(msg, react.emoji)}
                          className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] border ${
                            react.users.includes(currentUser._id) 
                              ? 'bg-blue-50 border-blue-200 text-blue-700' 
                              : 'bg-white border-gray-200 text-gray-600'
                          }`}
                        >
                          <span>{react.emoji}</span>
                          <span className="font-medium">{react.users.length}</span>
                        </button>
                      ))}
                    </div>
                  )}

                </div>
              </div>
            </div>
          );
        })
      )}
      <div ref={messagesEndRef} />
    </div>
  );
};

export default MessageList;
