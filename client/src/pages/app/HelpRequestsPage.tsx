import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Sparkles,
  MapPin,
  Clock,
  CheckCircle2,
  XCircle,
  Send,
  Star,
  AlertTriangle,
  Loader2,
  MessageSquare,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const HELP_CATEGORIES = [
  'Grocery and Essentials',
  'Elderly Assistance',
  'Education and Tutoring',
  'Household Support',
  'Transportation Accompaniment',
  'Community Support',
  'Other Non-Emergency Assistance',
] as const;

interface HelpRequestItem {
  id: string;
  _id: string;
  title: string;
  description: string;
  category: string;
  urgency: 'low' | 'medium' | 'high';
  preferredDate: string;
  preferredTime: string;
  serviceRadiusKm: number;
  requiredSkills: string[];
  preferredLanguages: string[];
  status: string;
  distanceKm?: number;
  location: { coordinates: [number, number]; areaName?: string };
  createdBy: { _id: string; name: string; profileImage?: string };
  acceptedVolunteer?: { _id: string; name: string } | null;
}

interface ApplicationItem {
  _id: string;
  requestId: string;
  volunteerId: { _id: string; name: string; skills: string[]; languages: string[] };
  message: string;
  matchScore?: number;
  matchExplanation?: string;
  status: 'Pending' | 'Accepted' | 'Declined' | 'Withdrawn';
}

interface MatchItem {
  volunteerId: string;
  name: string;
  skills: string[];
  languages: string[];
  areaName: string;
  distanceKm: number;
  matchScore: number;
  breakdown: {
    skillFit: number;
    availabilityFit: number;
    distanceFit: number;
    languageFit: number;
    preferenceFit: number;
  };
  explanation: string;
}

export const HelpRequestsPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [requests, setRequests] = useState<HelpRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [urgencyFilter, setUrgencyFilter] = useState('all');
  const [distanceFilter, setDistanceFilter] = useState('');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'created' | 'volunteered'>('all');

  const [showCreate, setShowCreate] = useState(searchParams.get('create') === '1');
  const [selectedId, setSelectedId] = useState<string | null>(searchParams.get('id'));
  const [selectedDetail, setSelectedDetail] = useState<HelpRequestItem | null>(null);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [matchMode, setMatchMode] = useState<string>('');
  const [loadingMatches, setLoadingMatches] = useState(false);

  // Create form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>(HELP_CATEGORIES[0]);
  const [urgency, setUrgency] = useState<'low' | 'medium' | 'high'>('medium');
  const [preferredDate, setPreferredDate] = useState(
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [preferredTime, setPreferredTime] = useState('Afternoon (4:00 PM)');
  const [skillsText, setSkillsText] = useState('');
  const [languagesText, setLanguagesText] = useState('English');
  const [creating, setCreating] = useState(false);

  // Apply & Review state
  const [applyMessage, setApplyMessage] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = {};
      if (search) params.search = search;
      if (categoryFilter !== 'all') params.category = categoryFilter;
      if (urgencyFilter !== 'all') params.urgency = urgencyFilter;
      if (distanceFilter) params.distanceKm = distanceFilter;
      if (scopeFilter !== 'all') params.mine = scopeFilter;

      const res = await api.get<{ requests: HelpRequestItem[] }>('/requests', { params });
      setRequests(res.data.requests);
      if (!selectedId && res.data.requests.length > 0) {
        setSelectedId(res.data.requests[0].id);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load help requests.'));
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, urgencyFilter, distanceFilter, scopeFilter, selectedId]);

  useEffect(() => {
    void fetchRequests();
  }, [fetchRequests]);

  const loadDetail = useCallback(async (id: string) => {
    try {
      const res = await api.get<{
        request: HelpRequestItem;
        applications: ApplicationItem[];
      }>(`/requests/${id}`);
      setSelectedDetail(res.data.request);
      setApplications(res.data.applications);
      setMatches([]);
    } catch (err) {
      setActionMessage(getApiErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    if (selectedId) {
      void loadDetail(selectedId);
    }
  }, [selectedId, loadDetail]);

  const handleSuggestDescription = async () => {
    if (!title.trim()) return;
    try {
      const res = await api.post<{ description: string; suggestedSkills: string[] }>(
        '/ai/suggest-description',
        { title, category }
      );
      setDescription(res.data.description);
      if (!skillsText.trim() && res.data.suggestedSkills.length) {
        setSkillsText(res.data.suggestedSkills.join(', '));
      }
    } catch {
      // Optional AI assist
    }
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setActionMessage(null);
    try {
      const res = await api.post<{ request: HelpRequestItem }>('/requests', {
        title,
        description,
        category,
        urgency,
        preferredDate,
        preferredTime,
        requiredSkills: skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        preferredLanguages: languagesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setTitle('');
      setDescription('');
      setSkillsText('');
      setShowCreate(false);
      setSelectedId(res.data.request.id);
      await fetchRequests();
      setActionMessage('Help request published!');
    } catch (err) {
      setActionMessage(getApiErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const handleFindMatches = async (id: string) => {
    setLoadingMatches(true);
    setActionMessage(null);
    try {
      const res = await api.post<{ matches: MatchItem[]; mode: string }>(
        `/requests/${id}/matches`
      );
      setMatches(res.data.matches);
      setMatchMode(res.data.mode);
    } catch (err) {
      setActionMessage(getApiErrorMessage(err));
    } finally {
      setLoadingMatches(false);
    }
  };

  const handleInviteVolunteer = async (requestId: string, volunteerId: string) => {
    try {
      await api.post(`/requests/${requestId}/invite`, { volunteerId });
      setActionMessage('Invitation sent to volunteer!');
    } catch (err) {
      setActionMessage(getApiErrorMessage(err));
    }
  };

  const handleApply = async (requestId: string) => {
    setActionMessage(null);
    try {
      await api.post(`/requests/${requestId}/applications`, { message: applyMessage });
      setApplyMessage('');
      await loadDetail(requestId);
      setActionMessage('Your volunteer application was submitted!');
    } catch (err) {
      setActionMessage(getApiErrorMessage(err));
    }
  };

  const handleApplicationDecision = async (appId: string, action: 'accept' | 'decline') => {
    setActionMessage(null);
    try {
      await api.patch(`/applications/${appId}/${action}`);
      if (selectedId) await loadDetail(selectedId);
      await fetchRequests();
      setActionMessage(
        action === 'accept' ? 'Volunteer accepted!' : 'Application declined.'
      );
    } catch (err) {
      setActionMessage(getApiErrorMessage(err));
    }
  };

  const handleProgress = async (appId: string, status: 'In Progress' | 'Completed') => {
    try {
      await api.patch(`/applications/${appId}/progress`, { status });
      if (selectedId) await loadDetail(selectedId);
      await fetchRequests();
      setActionMessage(`Request marked ${status}.`);
    } catch (err) {
      setActionMessage(getApiErrorMessage(err));
    }
  };

  const handleCancelRequest = async (requestId: string) => {
    try {
      await api.post(`/requests/${requestId}/cancel`);
      await loadDetail(requestId);
      await fetchRequests();
      setActionMessage('Request cancelled.');
    } catch (err) {
      setActionMessage(getApiErrorMessage(err));
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent, requestId: string) => {
    e.preventDefault();
    try {
      await api.post(`/requests/${requestId}/reviews`, {
        rating: reviewRating,
        comment: reviewComment,
      });
      setReviewComment('');
      setActionMessage('Thank you! Your review has been saved.');
    } catch (err) {
      setActionMessage(getApiErrorMessage(err));
    }
  };

  const startConversation = async (participantId: string, contextTitle: string, contextId: string) => {
    try {
      const res = await api.post<{ conversation: { _id: string } }>('/conversations', {
        participantId,
        contextType: 'request',
        contextId,
        contextTitle,
      });
      navigate(`/app/messages?id=${res.data.conversation._id}`);
    } catch (err) {
      setActionMessage(getApiErrorMessage(err));
    }
  };

  const isOwner = selectedDetail?.createdBy?._id === user?.id;
  const acceptedApp = applications.find((a) => a.status === 'Accepted');
  const isAcceptedVolunteer = selectedDetail?.acceptedVolunteer?._id === user?.id;

  return (
    <div className="space-y-6">
      {/* Non-Emergency Disclaimer */}
      <div className="rounded-2xl border border-[#F0E5DE] bg-[#FFF0E6]/60 px-4 py-3 flex items-center gap-3 text-xs text-[#252525]">
        <AlertTriangle className="w-4 h-4 text-[#FF671A] shrink-0" />
        <p>
          <strong>Non-Emergency Platform:</strong> GoodNeighbour coordinates everyday community assistance only. For medical, fire, or urgent safety emergencies, contact local emergency services immediately.
        </p>
      </div>

      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'created', 'volunteered'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setScopeFilter(tab)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer ${
                scopeFilter === tab
                  ? 'bg-[#171717] text-white'
                  : 'bg-white border border-[#F0E5DE] text-[#252525] hover:border-[#FF671A]'
              }`}
            >
              {tab === 'all' ? 'All Requests' : tab === 'created' ? 'My Requests' : 'Helping On'}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF671A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#E9560D] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {showCreate ? 'Close Form' : 'Create Help Request'}
        </button>
      </div>

      {actionMessage && (
        <div className="rounded-xl border border-[#FF671A]/30 bg-[#FFF0E6] px-4 py-3 text-xs font-semibold text-[#171717]">
          {actionMessage}
        </div>
      )}

      {/* Create Request Drawer */}
      {showCreate && (
        <form
          onSubmit={handleCreateRequest}
          className="rounded-3xl border border-[#F0E5DE] bg-white p-6 space-y-4 shadow-xs"
        >
          <h2 className="font-display text-lg font-bold text-[#171717]">
            New Community Help Request
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Request Title</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Grade 7 Algebra homework support"
                className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
              >
                {HELP_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold">Description</label>
              <button
                type="button"
                onClick={handleSuggestDescription}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF671A] hover:underline cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                AI Suggest Description
              </button>
            </div>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what help is needed, timing flexibility, and helpful details..."
              className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Urgency</label>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as 'low' | 'medium' | 'high')}
                className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Preferred Date</label>
              <input
                type="date"
                required
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Preferred Time</label>
              <input
                required
                value={preferredTime}
                onChange={(e) => setPreferredTime(e.target.value)}
                placeholder="e.g. Afternoon 4–6 PM"
                className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Languages (comma separated)</label>
              <input
                value={languagesText}
                onChange={(e) => setLanguagesText(e.target.value)}
                placeholder="English, Hindi"
                className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              Helpful Skills (comma separated)
            </label>
            <input
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="e.g. Algebra, Mathematics, Tutoring"
              className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FF671A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#E9560D] cursor-pointer"
          >
            {creating && <Loader2 className="w-4 h-4 animate-spin" />}
            Publish Request
          </button>
        </form>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-2xl border border-[#F0E5DE] bg-white p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#777777] absolute left-3 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search keyword or skill..."
            className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3 py-2 text-sm"
        >
          <option value="all">All Categories</option>
          {HELP_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={urgencyFilter}
          onChange={(e) => setUrgencyFilter(e.target.value)}
          className="rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3 py-2 text-sm"
        >
          <option value="all">All Urgency</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
        <select
          value={distanceFilter}
          onChange={(e) => setDistanceFilter(e.target.value)}
          className="rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3 py-2 text-sm"
        >
          <option value="">Any Distance</option>
          <option value="1">Within 1 km</option>
          <option value="3">Within 3 km</option>
          <option value="5">Within 5 km</option>
          <option value="15">Within 15 km</option>
        </select>
      </div>

      {/* Master-Detail Requests View */}
      {loading ? (
        <div className="text-center py-12 text-sm text-[#777777]">Loading requests...</div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-white p-6 text-sm text-red-700">
          {error}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Request List */}
          <div className="lg:col-span-5 space-y-3">
            {requests.length === 0 ? (
              <div className="rounded-2xl border border-[#F0E5DE] bg-white p-8 text-center text-sm text-[#777777]">
                No help requests match your current filters.
              </div>
            ) : (
              requests.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                    selectedId === item.id
                      ? 'border-[#FF671A] bg-white shadow-md'
                      : 'border-[#F0E5DE] bg-white hover:border-[#FF671A]/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#FFF0E6] px-2.5 py-0.5 text-[11px] font-bold text-[#FF671A]">
                      {item.status}
                    </span>
                    <span className="text-xs text-[#777777]">
                      {item.distanceKm !== undefined ? `~${item.distanceKm} km` : ''}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display font-bold text-sm text-[#171717]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#777777] line-clamp-2">{item.description}</p>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-[#777777]">
                    <span>{item.category}</span>
                    <span>{item.preferredDate}</span>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Selected Request Detail, AI Matching & Applications */}
          <div className="lg:col-span-7">
            {selectedDetail ? (
              <div className="rounded-3xl border border-[#F0E5DE] bg-white p-6 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#F0E5DE]">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="rounded-full bg-[#FF671A] px-3 py-0.5 text-xs font-bold text-white">
                        {selectedDetail.status}
                      </span>
                      <span className="rounded-full bg-[#FFF0E6] px-3 py-0.5 text-xs font-semibold text-[#FF671A]">
                        {selectedDetail.category}
                      </span>
                      <span className="text-xs font-medium text-[#777777]">
                        Urgency: {selectedDetail.urgency}
                      </span>
                    </div>
                    <h2 className="font-display text-2xl font-bold text-[#171717]">
                      {selectedDetail.title}
                    </h2>
                    <p className="mt-1 text-xs text-[#777777]">
                      Requested by {selectedDetail.createdBy?.name} ·{' '}
                      {selectedDetail.location?.areaName}
                    </p>
                  </div>

                  {isOwner && ['Open', 'Matching'].includes(selectedDetail.status) && (
                    <button
                      type="button"
                      onClick={() => handleCancelRequest(selectedDetail.id)}
                      className="rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      Cancel Request
                    </button>
                  )}
                </div>

                <p className="text-sm text-[#252525] leading-relaxed">
                  {selectedDetail.description}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#FFF9F5] rounded-2xl p-4 border border-[#F0E5DE]">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#FF671A]" />
                    <span>
                      <strong>Preferred:</strong> {selectedDetail.preferredDate} ·{' '}
                      {selectedDetail.preferredTime}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#FF671A]" />
                    <span>
                      <strong>Radius:</strong> {selectedDetail.serviceRadiusKm} km
                    </span>
                  </div>
                </div>

                {/* Progress Actions for Accepted Request */}
                {acceptedApp && (isOwner || isAcceptedVolunteer) && (
                  <div className="rounded-2xl border border-[#FF671A]/30 bg-[#FFF0E6]/50 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-[#171717]">
                        Accepted Volunteer: {acceptedApp.volunteerId?.name}
                      </p>
                      <p className="text-xs text-[#777777]">
                        Current status: {selectedDetail.status}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selectedDetail.status === 'Accepted' && (
                        <button
                          type="button"
                          onClick={() => handleProgress(acceptedApp._id, 'In Progress')}
                          className="rounded-xl bg-[#171717] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                        >
                          Start Assistance
                        </button>
                      )}
                      {['Accepted', 'In Progress'].includes(selectedDetail.status) && (
                        <button
                          type="button"
                          onClick={() => handleProgress(acceptedApp._id, 'Completed')}
                          className="rounded-xl bg-[#269B65] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                        >
                          Mark Complete
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          startConversation(
                            isOwner
                              ? acceptedApp.volunteerId._id
                              : selectedDetail.createdBy._id,
                            selectedDetail.title,
                            selectedDetail.id
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-[#F0E5DE] px-3.5 py-2 text-xs font-semibold text-[#252525] hover:border-[#FF671A] cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-[#FF671A]" />
                        Message
                      </button>
                    </div>
                  </div>
                )}

                {/* AI Volunteer Matching Panel */}
                {isOwner && ['Open', 'Matching'].includes(selectedDetail.status) && (
                  <div className="space-y-3 pt-2 border-t border-[#F0E5DE]">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-base font-bold text-[#171717]">
                        AI Volunteer Matching
                      </h3>
                      <button
                        type="button"
                        onClick={() => handleFindMatches(selectedDetail.id)}
                        disabled={loadingMatches}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF671A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E9560D] cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        {loadingMatches ? 'Matching...' : 'Run AI Matching'}
                      </button>
                    </div>

                    {matches.length > 0 && (
                      <div className="space-y-3">
                        <p className="text-[11px] text-[#777777]">
                          Ranked via {matchMode} (35% Skill · 25% Availability · 20% Distance · 10% Language · 10% Preference). Scores indicate compatibility, not a safety guarantee.
                        </p>
                        {matches.map((m) => (
                          <div
                            key={m.volunteerId}
                            className="rounded-2xl border border-[#F0E5DE] bg-[#FFF9F5] p-4 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <p className="text-sm font-bold text-[#171717]">{m.name}</p>
                                <p className="text-xs text-[#777777]">
                                  ~{m.distanceKm} km · {m.languages.join(', ')}
                                </p>
                              </div>
                              <div className="text-right">
                                <span className="font-display text-lg font-extrabold text-[#FF671A]">
                                  {m.matchScore}/100
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleInviteVolunteer(selectedDetail.id, m.volunteerId)
                                  }
                                  className="block mt-1 rounded-lg bg-[#171717] px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                                >
                                  Invite
                                </button>
                              </div>
                            </div>
                            <p className="text-xs text-[#252525]">{m.explanation}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Apply to Help (for non-owners) */}
                {!isOwner && ['Open', 'Matching'].includes(selectedDetail.status) && (
                  <div className="space-y-2.5 pt-3 border-t border-[#F0E5DE]">
                    <h3 className="font-display text-base font-bold text-[#171717]">
                      Offer to Help
                    </h3>
                    <textarea
                      rows={2}
                      value={applyMessage}
                      onChange={(e) => setApplyMessage(e.target.value)}
                      placeholder="Introduce yourself and share when you're available..."
                      className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => handleApply(selectedDetail.id)}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#FF671A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#E9560D] cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      Apply to Help
                    </button>
                  </div>
                )}

                {/* Applications List */}
                <div className="space-y-3 pt-3 border-t border-[#F0E5DE]">
                  <h3 className="font-display text-base font-bold text-[#171717]">
                    Applications ({applications.length})
                  </h3>
                  {applications.length === 0 ? (
                    <p className="text-xs text-[#777777]">No volunteer applications yet.</p>
                  ) : (
                    applications.map((app) => (
                      <div
                        key={app._id}
                        className="rounded-2xl border border-[#F0E5DE] bg-[#FFF9F5]/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-[#171717]">
                              {app.volunteerId?.name}
                            </p>
                            <span className="rounded-full bg-white border border-[#F0E5DE] px-2 py-0.5 text-[10px] font-bold">
                              {app.status}
                            </span>
                            {app.matchScore !== undefined && (
                              <span className="text-[11px] font-bold text-[#FF671A]">
                                {app.matchScore}/100 fit
                              </span>
                            )}
                          </div>
                          {app.message && (
                            <p className="text-xs text-[#252525]">{app.message}</p>
                          )}
                          {app.matchExplanation && (
                            <p className="text-[11px] text-[#777777]">{app.matchExplanation}</p>
                          )}
                        </div>

                        {isOwner && app.status === 'Pending' && (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleApplicationDecision(app._id, 'accept')}
                              className="inline-flex items-center gap-1 rounded-xl bg-[#269B65] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApplicationDecision(app._id, 'decline')}
                              className="inline-flex items-center gap-1 rounded-xl border border-[#F0E5DE] bg-white px-3 py-1.5 text-xs font-semibold text-[#DC4C4C] cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Decline
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>

                {/* Review Form when Completed */}
                {selectedDetail.status === 'Completed' && (isOwner || isAcceptedVolunteer) && (
                  <form
                    onSubmit={(e) => handleReviewSubmit(e, selectedDetail.id)}
                    className="rounded-2xl border border-[#F0E5DE] bg-[#FFF9F5] p-4 space-y-3"
                  >
                    <h3 className="font-display text-sm font-bold text-[#171717] flex items-center gap-1.5">
                      <Star className="w-4 h-4 text-[#FF671A]" />
                      Leave a Review
                    </h3>
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewRating(star)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer ${
                            reviewRating >= star
                              ? 'bg-[#FF671A] text-white'
                              : 'bg-white border border-[#F0E5DE] text-[#777777]'
                          }`}
                        >
                          {star}★
                        </button>
                      ))}
                    </div>
                    <input
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Share how the assistance went..."
                      className="w-full rounded-xl border border-[#F0E5DE] bg-white px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#171717] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      Submit Review
                    </button>
                  </form>
                )}
              </div>
            ) : (
              <div className="rounded-3xl border border-[#F0E5DE] bg-white p-10 text-center text-sm text-[#777777]">
                Select a help request to inspect details, AI matches, and applications.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
