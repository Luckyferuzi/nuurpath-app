import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import io from 'socket.io-client';
import axios, { BACKEND_ORIGIN, getStoredAuthToken } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import ChatAttachment from './ChatAttachment';
import { StaffPageShell } from './staff/WorkspacePrimitives.jsx';

const ChatComponent = () => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [persistedThreads, setPersistedThreads] = useState([]);
  const [activeUsers, setActiveUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [socketError, setSocketError] = useState('');
  const selectedUserRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    selectedUserRef.current = selectedUser;
  }, [selectedUser]);

  const loadThreads = useCallback(async () => {
    try {
      const res = await axios.get('/chat/threads');
      setPersistedThreads(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Error loading persisted chat threads:', err);
    }
  }, []);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  useEffect(() => {
    if (!user) return undefined;

    const token = getStoredAuthToken();
    if (!token) {
      setSocketError('Admin chat is unavailable because your session token is missing. Please sign in again.');
      return undefined;
    }

    const newSocket = io(BACKEND_ORIGIN, { auth: { token } });
    setSocket(newSocket);

    newSocket.on('connect', () => {
      setSocketError('');
      newSocket.emit('register_user');
    });

    newSocket.on('active_users', (users) => {
      const uniqueMap = new Map();
      (Array.isArray(users) ? users : []).forEach((u) => {
        if (u?.userId && u.userId !== user?.id) {
          uniqueMap.set(u.userId, u);
        }
      });
      setActiveUsers(Array.from(uniqueMap.values()));
    });

    newSocket.on('receive_message', (data) => {
      if (selectedUserRef.current && data.room === selectedUserRef.current.roomKey) {
        setMessages((prev) => [...prev, data]);
      }
      loadThreads();
    });

    newSocket.on('load_messages', (history) => {
      setMessages(Array.isArray(history) ? history : []);
    });

    newSocket.on('display_typing', (data) => {
      if (selectedUserRef.current && data.room === selectedUserRef.current.roomKey) {
        setIsTyping(true);
      }
    });

    newSocket.on('hide_typing', (data) => {
      if (selectedUserRef.current && data.room === selectedUserRef.current.roomKey) {
        setIsTyping(false);
      }
    });

    newSocket.on('chat_error', (data) => {
      setSocketError(data?.message || 'Admin chat is unavailable right now.');
    });

    newSocket.on('connect_error', (err) => {
      console.error('Admin chat socket error:', err.message);
      setSocketError('Admin chat connection unavailable right now. Showing persisted history where available.');
    });

    return () => newSocket.disconnect();
  }, [user, loadThreads]);

  useEffect(() => {
    if (socket && selectedUser?.userId) {
      socket.emit('join_room', { targetUserId: selectedUser.userId });
    }
  }, [selectedUser, socket]);

  useEffect(() => {
    setIsTyping(false);
  }, [selectedUser]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const mergedThreads = useMemo(() => {
    const map = new Map();

    persistedThreads.forEach((t) => {
      map.set(String(t.userId), {
        userId: t.userId,
        roomKey: t.roomKey || `support:user:${t.userId}`,
        name: t.name || 'Customer',
        email: t.email || '',
        lastMessage: t.lastMessage || '',
        lastMessageAt: t.lastMessageAt,
        unreadCount: t.unreadCount || 0,
        online: false,
      });
    });

    activeUsers.forEach((u) => {
      const existing = map.get(String(u.userId));
      map.set(String(u.userId), {
        ...(existing || {}),
        userId: u.userId,
        roomKey: u.roomKey || existing?.roomKey || `support:user:${u.userId}`,
        name: u.name || existing?.name || 'Customer',
        email: u.email || existing?.email || '',
        lastMessage: existing?.lastMessage || 'Online now',
        lastMessageAt: existing?.lastMessageAt || new Date().toISOString(),
        unreadCount: existing?.unreadCount || 0,
        online: true,
      });
    });

    return Array.from(map.values()).sort((a, b) => {
      if (a.online !== b.online) return a.online ? -1 : 1;
      return new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0);
    });
  }, [persistedThreads, activeUsers]);

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return mergedThreads;
    return mergedThreads.filter(
      (t) =>
        (t.name || '').toLowerCase().includes(q) ||
        (t.email || '').toLowerCase().includes(q) ||
        (t.lastMessage || '').toLowerCase().includes(q),
    );
  }, [mergedThreads, searchQuery]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!message.trim() || !socket || !selectedUser) return;

    socket.emit('send_message', {
      targetUserId: selectedUser.userId,
      message,
    });
    setMessage('');

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    socket.emit('stop_typing', { targetUserId: selectedUser.userId });
  };

  const handleInputChange = (e) => {
    setMessage(e.target.value);
    if (!socket || !selectedUser) return;

    socket.emit('typing', { targetUserId: selectedUser.userId });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('stop_typing', { targetUserId: selectedUser.userId });
    }, 2000);
  };

  const handleResolve = () => {
    if (!socket || !selectedUser) return;
    if (window.confirm('Mark this support conversation as resolved?')) {
      socket.emit('resolve_chat', { targetUserId: selectedUser.userId });
    }
  };

  return (
    <StaffPageShell
      eyebrow="Support Desk"
      title="Customer Chat"
      description="Respond to live travelers and browse saved support conversations."
    >
      <div className="flex h-[620px] flex-col overflow-hidden rounded-2xl border border-[#E4E8E5] bg-white shadow-xs md:flex-row">
        <aside className={`${selectedUser ? 'hidden md:flex' : 'flex'} w-full flex-1 flex-col border-[#E4E8E5] bg-white md:w-80 md:flex-none md:border-r`}>
          <div className="p-3 border-b border-[#E4E8E5] bg-[#F7F8F6]">
            <input
              type="search"
              placeholder="Search conversations..."
              className="w-full rounded-xl border border-[#E4E8E5] bg-white px-3 py-2 text-sm text-[#081B26] focus:border-[#081B26] focus:outline-none"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <ul className="flex-1 overflow-y-auto divide-y divide-[#E4E8E5]">
            {filteredThreads.map((thread) => {
              const active = String(selectedUser?.userId) === String(thread.userId);
              return (
                <li
                  key={thread.userId}
                  onClick={() => setSelectedUser(thread)}
                  className={`p-3.5 cursor-pointer transition ${active ? 'bg-[#F7F8F6]' : 'hover:bg-[#F7F8F6]/60'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ${thread.online ? 'bg-[#0B5D3B]' : 'bg-[#CBD4CE]'}`}
                        title={thread.online ? 'Online' : 'Offline'}
                      />
                      <span className="font-semibold text-sm text-[#081B26] truncate">{thread.name}</span>
                    </div>
                    {thread.unreadCount > 0 && (
                      <span className="rounded-full bg-[#C49A3D] px-2 py-0.5 text-[10px] font-bold text-[#081B26]">
                        {thread.unreadCount}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#6D7C75] truncate mt-0.5">{thread.email}</div>
                  {thread.lastMessage && (
                    <div className="text-xs text-[#4A5A53] truncate mt-1">{thread.lastMessage}</div>
                  )}
                </li>
              );
            })}
            {filteredThreads.length === 0 && (
              <li className="p-6 text-center text-sm text-[#6D7C75]">No customer conversations yet.</li>
            )}
          </ul>
        </aside>

        <section className={`${selectedUser ? 'flex' : 'hidden md:flex'} flex-1 flex-col bg-[#F7F8F6]`}>
          {selectedUser ? (
            <>
              <div className="flex items-center justify-between gap-3 border-b border-[#E4E8E5] bg-white px-4 py-3 sm:px-5 sm:py-3.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedUser(null)}
                    className="inline-flex shrink-0 items-center rounded-full border border-[#E4E8E5] bg-[#F7F8F6] px-2.5 py-1 text-xs font-semibold text-[#081B26] md:hidden"
                  >
                    ← Chats
                  </button>
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold text-[#081B26]">{selectedUser.name}</h3>
                    <p className="truncate text-xs text-[#6D7C75]">{selectedUser.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleResolve}
                  className="rounded-full bg-[#0B5D3B] px-4 py-1.5 text-xs font-semibold text-white hover:opacity-95"
                >
                  Mark Resolved
                </button>
              </div>

              {socketError && (
                <div className="px-4 py-2.5 bg-amber-50 text-[#9A7422] text-xs border-b border-amber-200">
                  {socketError}
                </div>
              )}

              <div className="flex-1 p-5 overflow-y-auto">
                {messages.map((msg, idx) =>
                  msg.author === 'System' ? (
                    <div key={`${msg.time || 'system'}-${idx}`} className="flex justify-center my-3">
                      <span className="bg-white border border-[#E4E8E5] text-[#4A5A53] text-xs px-3 py-1 rounded-full font-medium">
                        {msg.message}
                      </span>
                    </div>
                  ) : (
                    <div
                      key={`${msg.time || 'message'}-${idx}`}
                      className={`mb-3 flex ${msg.email === user.email ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[72%] px-4 py-2.5 rounded-2xl text-sm shadow-xs ${
                          msg.email === user.email
                            ? 'bg-[#081B26] text-white rounded-br-none'
                            : 'bg-white border border-[#E4E8E5] text-[#081B26] rounded-bl-none'
                        }`}
                      >
                        <div className="text-[11px] opacity-70 mb-1 font-semibold">{msg.author}</div>
                        {msg.message && (msg.message.startsWith('/uploads/') || msg.message.startsWith('/api/chat/files/')) ? (
                          <div className="mt-1">
                            <ChatAttachment path={msg.message} />
                          </div>
                        ) : (
                          <p>{msg.message}</p>
                        )}
                        <span className="text-[10px] block mt-1 text-right opacity-70">
                          {msg.time ? new Date(msg.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                        </span>
                      </div>
                    </div>
                  ),
                )}
                {isTyping && <div className="text-xs text-[#6D7C75] italic ml-2">Customer is typing...</div>}
                <div ref={messagesEndRef} />
              </div>

              <form onSubmit={handleSendMessage} className="p-3.5 bg-white border-t border-[#E4E8E5] flex gap-3">
                <input
                  type="text"
                  value={message}
                  onChange={handleInputChange}
                  placeholder="Write a reply..."
                  className="flex-1 rounded-xl border border-[#E4E8E5] px-4 py-2.5 text-sm focus:border-[#081B26] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[#C49A3D] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#081B26] hover:bg-[#d6ad50]"
                >
                  Send
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-[#6D7C75] px-6 text-center">
              {socketError || 'Select a customer conversation on the left to view messages and reply.'}
            </div>
          )}
        </section>
      </div>
    </StaffPageShell>
  );
};

export default ChatComponent;
