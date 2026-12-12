import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, MapPin, Users, Plus, Bell, Loader2 } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

const EVENT_CATEGORIES = [
  'Neighborhood Cleanup',
  'Tree Plantation',
  'Book Donation Drive',
  'Food Distribution',
  'Educational Workshop',
  'Community Awareness',
];

interface CommunityEventItem {
  id: string;
  _id: string;
  title: string;
  description: string;
  category: string;
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
  participantCount: number;
  isRegistered: boolean;
  status: string;
  distanceKm?: number;
  location: { areaName?: string };
  organizer: { _id: string; name: string };
}

export const EventsPage: React.FC = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [events, setEvents] = useState<CommunityEventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(searchParams.get('create') === '1');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(EVENT_CATEGORIES[0]);
  const [date, setDate] = useState(new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:30');
  const [capacity, setCapacity] = useState(25);
  const [areaName, setAreaName] = useState('Oakridge Pocket Park');
  const [creating, setCreating] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ events: CommunityEventItem[] }>('/events');
      setEvents(res.data.events);
    } catch (err) {
      setMessage(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setMessage(null);
    try {
      await api.post('/events', {
        title,
        description,
        category,
        date,
        startTime,
        endTime,
        capacity: Number(capacity),
        areaName,
      });
      setTitle('');
      setDescription('');
      setShowCreate(false);
      await loadEvents();
      setMessage('Community event created!');
    } catch (err) {
      setMessage(getApiErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const handleToggleRegister = async (event: CommunityEventItem) => {
    try {
      if (event.isRegistered) {
        await api.delete(`/events/${event.id}/register`);
        setMessage('Registration cancelled.');
      } else {
        await api.post(`/events/${event.id}/register`);
        setMessage('Registered for event!');
      }
      await loadEvents();
    } catch (err) {
      setMessage(getApiErrorMessage(err));
    }
  };

  const handleSendReminders = async (eventId: string) => {
    try {
      const res = await api.post<{ sentCount: number }>(`/events/${eventId}/reminders`);
      setMessage(`Sent reminders to ${res.data.sentCount} registered participant(s).`);
    } catch (err) {
      setMessage(getApiErrorMessage(err));
    }
  };

  const handleCancelEvent = async (eventId: string) => {
    try {
      await api.delete(`/events/${eventId}`);
      await loadEvents();
      setMessage('Event cancelled.');
    } catch (err) {
      setMessage(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#777777]">
          Join cleanups, workshops, and local drives or organize one for your block.
        </p>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#FF671A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#E9560D] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {showCreate ? 'Close' : 'Create Event'}
        </button>
      </div>

      {message && (
        <div className="rounded-xl border border-[#FF671A]/30 bg-[#FFF0E6] px-4 py-2.5 text-xs font-semibold text-[#171717]">
          {message}
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="rounded-3xl border border-[#F0E5DE] bg-white p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-[#171717]">
            Create Community Event
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Event title"
              className="rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
            >
              {EVENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <textarea
            required
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Event purpose, tools to bring, meeting spot..."
            className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3 py-2 text-sm"
            />
            <input
              type="time"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3 py-2 text-sm"
            />
            <input
              type="time"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3 py-2 text-sm"
            />
            <input
              type="number"
              min={1}
              max={1000}
              value={capacity}
              onChange={(e) => setCapacity(Number(e.target.value))}
              placeholder="Capacity"
              className="rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3 py-2 text-sm"
            />
            <input
              value={areaName}
              onChange={(e) => setAreaName(e.target.value)}
              placeholder="Venue / Area"
              className="rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FF671A] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            {creating && <Loader2 className="w-4 h-4 animate-spin" />}
            Publish Event
          </button>
        </form>
      )}

      {loading ? (
        <div className="py-10 text-center text-sm text-[#777777]">Loading community events...</div>
      ) : events.length === 0 ? (
        <div className="rounded-3xl border border-[#F0E5DE] bg-white p-10 text-center text-sm text-[#777777]">
          No community events scheduled yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {events.map((ev) => {
            const isOrganizer = ev.organizer?._id === user?.id;
            const full = ev.participantCount >= ev.capacity;
            return (
              <div
                key={ev.id}
                className="rounded-3xl border border-[#F0E5DE] bg-white p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[#FFF0E6] px-3 py-0.5 text-[11px] font-bold text-[#FF671A]">
                      {ev.category}
                    </span>
                    <span className="text-xs font-semibold text-[#777777]">{ev.status}</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#171717]">{ev.title}</h3>
                  <p className="text-sm text-[#252525]/85">{ev.description}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#777777]">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#FF671A]" />
                      {ev.date} · {ev.startTime}–{ev.endTime}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#FF671A]" />
                      {ev.location?.areaName}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#FF671A]" />
                      {ev.participantCount} / {ev.capacity} registered
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#F0E5DE] flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-[#777777]">Organizer: {ev.organizer?.name}</span>
                  <div className="flex flex-wrap gap-2">
                    {ev.status === 'Upcoming' && (
                      <button
                        type="button"
                        disabled={!ev.isRegistered && full}
                        onClick={() => handleToggleRegister(ev)}
                        className={`rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer ${
                          ev.isRegistered
                            ? 'border border-[#F0E5DE] bg-[#FFF9F5] text-[#252525]'
                            : full
                              ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                              : 'bg-[#FF671A] text-white hover:bg-[#E9560D]'
                        }`}
                      >
                        {ev.isRegistered ? 'Cancel Registration' : full ? 'Event Full' : 'Register'}
                      </button>
                    )}
                    {isOrganizer && ev.status === 'Upcoming' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSendReminders(ev.id)}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#F0E5DE] px-3 py-2 text-xs font-semibold text-[#252525] cursor-pointer"
                        >
                          <Bell className="w-3.5 h-3.5 text-[#FF671A]" />
                          Remind
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCancelEvent(ev.id)}
                          className="rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
