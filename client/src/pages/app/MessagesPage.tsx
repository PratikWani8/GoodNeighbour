import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Send, MessageSquare } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api';
import { getSocket } from '../../lib/socket';
import { useAuth } from '../../context/AuthContext';

interface ConversationItem {
  id: string;
  _id: string;
  participants: Array<{ _id: string; name: string; role: string }>;
  contextType: string;
  contextTitle?: string;
  lastMessageText: string;
  lastMessageAt: string;
  unreadCount: number;
}

interface MessageItem {
  _id: string;
  conversationId: string;
  senderId: { _id: string; name: string };
  content: string;
  readBy: string[];
  createdAt: string;
}

export const MessagesPage: React.FC = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(searchParams.get('id'));
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadConversations = useCallback(async () => {
    try {
      const res = await api.get<{ conversations: ConversationItem[] }>('/conversations');
      setConversations(res.data.conversations);
      if (!selectedId && res.data.conversations.length > 0) {
        setSelectedId(res.data.conversations[0].id);
      }
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  }, [selectedId]);

  const loadMessages = useCallback(async (convoId: string) => {
    try {
      const res = await api.get<{ messages: MessageItem[] }>(
        `/conversations/${convoId}/messages`
      );
      setMessages(res.data.messages);
      setConversations((prev) =>
        prev.map((c) => (c.id === convoId ? { ...c, unreadCount: 0 } : c))
      );
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!selectedId) return;
    void loadMessages(selectedId);

    const socket = getSocket();
    if (!socket) return;
    socket.emit('conversation:join', selectedId);

    const handleNewMsg = (msg: MessageItem) => {
      if (msg.conversationId === selectedId) {
        setMessages((prev) =>
          prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]
        );
      }
      void loadConversations();
    };

    socket.on('message:new', handleNewMsg);
    return () => {
      socket.emit('conversation:leave', selectedId);
      socket.off('message:new', handleNewMsg);
    };
  }, [selectedId, loadMessages, loadConversations]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !draft.trim()) return;
    const text = draft.trim();
    setDraft('');
    try {
      const res = await api.post<{ message: MessageItem }>(
        `/conversations/${selectedId}/messages`,
        { content: text }
      );
      setMessages((prev) =>
        prev.some((m) => m._id === res.data.message._id)
          ? prev
          : [...prev, res.data.message]
      );
      void loadConversations();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const selectedConvo = conversations.find((c) => c.id === selectedId);
  const otherParticipant = selectedConvo?.participants.find((p) => p._id !== user?.id);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[560px]">
      {/* Conversation Sidebar */}
      <aside className="lg:col-span-4 rounded-3xl border border-[#F0E5DE] bg-white p-4 space-y-2">
        <h2 className="font-display text-base font-bold text-[#171717] px-2 pb-2 border-b border-[#F0E5DE]">
          Conversations
        </h2>
        {conversations.length === 0 ? (
          <p className="py-10 text-center text-xs text-[#777777]">
            No conversations yet. Message a neighbour from Volunteers or an accepted Request.
          </p>
        ) : (
          conversations.map((c) => {
            const other = c.participants.find((p) => p._id !== user?.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(c.id)}
                className={`w-full text-left rounded-2xl p-3.5 transition-colors cursor-pointer ${
                  selectedId === c.id
                    ? 'bg-[#FFF0E6] border border-[#FF671A]/30'
                    : 'hover:bg-[#FFF9F5]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#171717]">
                    {other?.name || 'Neighbour'}
                  </span>
                  {c.unreadCount > 0 && (
                    <span className="rounded-full bg-[#FF671A] px-2 py-0.5 text-[10px] font-bold text-white">
                      {c.unreadCount}
                    </span>
                  )}
                </div>
                {c.contextTitle && (
                  <p className="text-[11px] font-semibold text-[#FF671A] truncate">
                    {c.contextTitle}
                  </p>
                )}
                <p className="text-xs text-[#777777] truncate mt-0.5">
                  {c.lastMessageText || 'Start the conversation'}
                </p>
              </button>
            );
          })
        )}
      </aside>

      {/* Active Message Thread */}
      <section className="lg:col-span-8 rounded-3xl border border-[#F0E5DE] bg-white flex flex-col overflow-hidden">
        {selectedConvo ? (
          <>
            <div className="px-6 py-4 border-b border-[#F0E5DE] flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-[#171717]">
                  {otherParticipant?.name || 'Conversation'}
                </h3>
                <p className="text-xs text-[#777777]">
                  {selectedConvo.contextTitle || 'Direct Community Message'}
                </p>
              </div>
              <span className="rounded-full bg-[#FFF0E6] px-2.5 py-1 text-[11px] font-semibold text-[#FF671A]">
                Private Thread
              </span>
            </div>

            <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[420px] bg-[#FFF9F5]/60">
              {messages.map((m) => {
                const mine = m.senderId?._id === user?.id;
                return (
                  <div
                    key={m._id}
                    className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${
                        mine
                          ? 'bg-[#FF671A] text-white'
                          : 'bg-white border border-[#F0E5DE] text-[#171717]'
                      }`}
                    >
                      <p>{m.content}</p>
                      <span
                        className={`block mt-1 text-[10px] ${
                          mine ? 'text-white/75' : 'text-[#777777]'
                        }`}
                      >
                        {new Date(m.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                        {mine && m.readBy.length > 1 ? ' · Read' : ''}
                      </span>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            {error && (
              <div className="px-5 py-2 text-xs text-red-700 bg-red-50">{error}</div>
            )}

            <form
              onSubmit={handleSend}
              className="p-4 border-t border-[#F0E5DE] flex items-center gap-3 bg-white"
            >
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a respectful message..."
                className="flex-1 rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-4 py-2.5 text-sm focus:border-[#FF671A] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF671A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#E9560D] cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Send
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-10 text-center text-sm text-[#777777] gap-2">
            <MessageSquare className="w-8 h-8 text-[#FF671A]" />
            Select a conversation to view messages.
          </div>
        )}
      </section>
    </div>
  );
};
