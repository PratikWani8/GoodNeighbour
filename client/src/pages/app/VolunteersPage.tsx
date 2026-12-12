import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Languages, Clock, MessageSquare, Search } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api';

interface VolunteerProfile {
  id: string;
  name: string;
  bio: string;
  profileImage: string;
  skills: string[];
  languages: string[];
  availability: {
    days: string[];
    timeSlots: string[];
    categories: string[];
  };
  areaName?: string;
  location: { areaName?: string };
  distanceKm: number;
}

export const VolunteersPage: React.FC = () => {
  const navigate = useNavigate();
  const [volunteers, setVolunteers] = useState<VolunteerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [language, setLanguage] = useState('');
  const [maxDistanceKm, setMaxDistanceKm] = useState('10');

  const fetchVolunteers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = { maxDistanceKm };
      if (search) params.search = search;
      if (language) params.language = language;
      const res = await api.get<{ volunteers: VolunteerProfile[] }>('/users/volunteers', {
        params,
      });
      setVolunteers(res.data.volunteers);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, language, maxDistanceKm]);

  useEffect(() => {
    void fetchVolunteers();
  }, [fetchVolunteers]);

  const handleMessage = async (volunteerId: string) => {
    try {
      const res = await api.post<{ conversation: { _id: string } }>('/conversations', {
        participantId: volunteerId,
        contextType: 'direct',
      });
      navigate(`/app/messages?id=${res.data.conversation._id}`);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl border border-[#F0E5DE] bg-white p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#777777] absolute left-3 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or skill..."
            className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <input
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          placeholder="Filter language (e.g. Hindi, Marathi)"
          className="rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3 py-2 text-sm"
        />
        <select
          value={maxDistanceKm}
          onChange={(e) => setMaxDistanceKm(e.target.value)}
          className="rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3 py-2 text-sm"
        >
          <option value="3">Within 3 km</option>
          <option value="5">Within 5 km</option>
          <option value="10">Within 10 km</option>
          <option value="25">Within 25 km</option>
        </select>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#777777]">Discovering nearby volunteers...</div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-white p-6 text-sm text-red-700">
          {error}
        </div>
      ) : volunteers.length === 0 ? (
        <div className="rounded-3xl border border-[#F0E5DE] bg-white p-10 text-center text-sm text-[#777777]">
          No opted-in volunteers found within this radius and filter combination.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {volunteers.map((v) => (
            <div
              key={v.id}
              className="rounded-3xl border border-[#F0E5DE] bg-white p-6 flex flex-col justify-between space-y-4 shadow-xs"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#171717]">{v.name}</h3>
                    <p className="text-xs text-[#777777] flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#FF671A]" />
                      {v.location?.areaName || 'Local'} · ~{v.distanceKm} km
                    </p>
                  </div>
                </div>
                {v.bio && <p className="text-xs text-[#252525]/85 leading-relaxed">{v.bio}</p>}
                <div className="flex flex-wrap gap-1.5">
                  {v.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg bg-[#FFF9F5] border border-[#F0E5DE] px-2.5 py-0.5 text-[11px] font-medium"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
                <div className="text-xs text-[#777777] space-y-1">
                  <p className="flex items-center gap-1.5">
                    <Languages className="w-3.5 h-3.5 text-[#FF671A]" />
                    {v.languages.join(', ')}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#FF671A]" />
                    {v.availability.days.join(', ')} ({v.availability.timeSlots.join(', ')})
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleMessage(v.id)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFF0E6] px-4 py-2.5 text-xs font-bold text-[#FF671A] hover:bg-[#FF671A] hover:text-white transition-colors cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Message Neighbour
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
