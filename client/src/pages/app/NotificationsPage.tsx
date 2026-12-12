import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, CheckCheck } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api';
import { getSocket } from '../../lib/socket';

interface NotificationRecord {
  _id: string;
  type: string;
  title: string;
  body: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

export const NotificationsPage: React.FC = () => {
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ notifications: NotificationRecord[] }>('/notifications');
      setNotifications(res.data.notifications);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
    const socket = getSocket();
    if (!socket) return;

    const handleNew = (notif: NotificationRecord) => {
      setNotifications((prev) => [notif, ...prev]);
    };
    socket.on('notification:new', handleNew);
    return () => {
      socket.off('notification:new', handleNew);
    };
  }, [loadNotifications]);

  const markRead = async (id: string) => {
    await api.patch(`/notifications/${id}/read`);
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)));
  };

  const markAllRead = async () => {
    await api.patch('/notifications/read-all');
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#777777]">
          Real-time updates for applications, messages, resources, and community events.
        </p>
        <button
          type="button"
          onClick={markAllRead}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#F0E5DE] bg-white px-4 py-2 text-xs font-semibold text-[#252525] hover:border-[#FF671A] cursor-pointer"
        >
          <CheckCheck className="w-4 h-4 text-[#FF671A]" />
          Mark all read
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-10 text-center text-sm text-[#777777]">Loading notifications...</div>
      ) : notifications.length === 0 ? (
        <div className="rounded-3xl border border-[#F0E5DE] bg-white p-12 text-center space-y-2">
          <Bell className="w-8 h-8 text-[#FF671A] mx-auto" />
          <p className="text-sm text-[#777777]">You are all caught up!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`rounded-2xl border p-4 flex items-start justify-between gap-4 ${
                n.read
                  ? 'border-[#F0E5DE] bg-white'
                  : 'border-[#FF671A]/35 bg-[#FFF0E6]/45'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!n.read && <span className="h-2 w-2 rounded-full bg-[#FF671A]" />}
                  <h3 className="text-sm font-bold text-[#171717]">{n.title}</h3>
                </div>
                <p className="text-xs text-[#252525]/85">{n.body}</p>
                <div className="flex items-center gap-3 pt-1 text-[11px] text-[#777777]">
                  <span>{new Date(n.createdAt).toLocaleString()}</span>
                  {n.link && (
                    <Link to={n.link} className="font-semibold text-[#FF671A] hover:underline">
                      Open →
                    </Link>
                  )}
                </div>
              </div>
              {!n.read && (
                <button
                  type="button"
                  onClick={() => markRead(n._id)}
                  className="rounded-xl bg-white border border-[#F0E5DE] px-3 py-1.5 text-xs font-semibold text-[#252525] hover:border-[#FF671A] cursor-pointer shrink-0"
                >
                  <Check className="w-3.5 h-3.5 inline mr-1 text-[#FF671A]" />
                  Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
