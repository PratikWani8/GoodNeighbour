import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Package, Plus, Search, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

const RESOURCE_CATEGORIES = [
  'Books',
  'Educational Materials',
  'Tools',
  'Furniture',
  'Clothing',
  'Sports Equipment',
  'Electronics',
  'Mobility Aids',
  'Other Useful Items',
];

interface ResourceItem {
  id: string;
  _id: string;
  title: string;
  description: string;
  category: string;
  exchangeType: 'give' | 'donate' | 'lend' | 'borrow';
  condition: string;
  availability: string;
  status: string;
  distanceKm?: number;
  location: { areaName?: string };
  owner: { _id: string; name: string };
}

interface ResourceRequestItem {
  _id: string;
  resourceId: { _id: string; title: string; exchangeType: string };
  requesterId: { _id: string; name: string };
  ownerId: { _id: string; name: string };
  message: string;
  pickupDate?: string;
  returnDate?: string;
  status: string;
}

export const ResourcesPage: React.FC = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [myRequests, setMyRequests] = useState<ResourceRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [showCreate, setShowCreate] = useState(searchParams.get('create') === '1');

  // Create form
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [newCategory, setNewCategory] = useState(RESOURCE_CATEGORIES[0]);
  const [exchangeType, setExchangeType] = useState<'give' | 'donate' | 'lend' | 'borrow'>('lend');
  const [condition, setCondition] = useState<'new' | 'like_new' | 'good' | 'fair'>('good');
  const [availability, setAvailability] = useState('Weekends & Evenings');
  const [creating, setCreating] = useState(false);

  // Request modal state
  const [requestTarget, setRequestTarget] = useState<ResourceItem | null>(null);
  const [reqNote, setReqNote] = useState('');
  const [pickupDate, setPickupDate] = useState('');
  const [returnDate, setReturnDate] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (search) params.search = search;
      if (category !== 'all') params.category = category;

      const [resList, reqList] = await Promise.all([
        api.get<{ resources: ResourceItem[] }>('/resources', { params }),
        api.get<{ requests: ResourceRequestItem[] }>('/resources/requests/mine'),
      ]);
      setResources(resList.data.resources);
      setMyRequests(reqList.data.requests);
    } catch (err) {
      setMessage(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setMessage(null);
    try {
      await api.post('/resources', {
        title,
        description,
        category: newCategory,
        exchangeType,
        condition,
        availability,
      });
      setTitle('');
      setDescription('');
      setShowCreate(false);
      await loadData();
      setMessage('Resource listing published!');
    } catch (err) {
      setMessage(getApiErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestTarget) return;
    try {
      await api.post(`/resources/${requestTarget.id}/requests`, {
        message: reqNote,
        pickupDate,
        returnDate,
      });
      setRequestTarget(null);
      setReqNote('');
      await loadData();
      setMessage('Resource request sent to owner!');
    } catch (err) {
      setMessage(getApiErrorMessage(err));
    }
  };

  const handleReqStatus = async (reqId: string, status: string) => {
    try {
      await api.patch(`/resources/requests/${reqId}`, { status });
      await loadData();
      setMessage(`Updated request status to ${status}.`);
    } catch (err) {
      setMessage(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#777777] absolute left-3 top-3" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tools, books, furniture..."
              className="w-full rounded-xl border border-[#F0E5DE] bg-white pl-9 pr-3 py-2 text-sm"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-[#F0E5DE] bg-white px-3 py-2 text-sm"
          >
            <option value="all">All Categories</option>
            {RESOURCE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#FF671A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#E9560D] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {showCreate ? 'Close' : 'Share Resource'}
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
            List an Item to Share, Lend, or Donate
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Item title (e.g. Cordless Drill)"
              className="rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
            >
              {RESOURCE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={exchangeType}
              onChange={(e) => setExchangeType(e.target.value as typeof exchangeType)}
              className="rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
            >
              <option value="lend">Lend (Temporary)</option>
              <option value="give">Give Away</option>
              <option value="donate">Donate</option>
              <option value="borrow">Looking to Borrow</option>
            </select>
          </div>
          <textarea
            required
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Condition, pickup notes, or specs..."
            className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value as typeof condition)}
              className="rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
            >
              <option value="new">New</option>
              <option value="like_new">Like New</option>
              <option value="good">Good</option>
              <option value="fair">Fair</option>
            </select>
            <input
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              placeholder="Pickup availability"
              className="rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FF671A] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            {creating && <Loader2 className="w-4 h-4 animate-spin" />}
            Publish Resource
          </button>
        </form>
      )}

      {/* Request Item Modal Inline */}
      {requestTarget && (
        <form
          onSubmit={handleRequestSubmit}
          className="rounded-3xl border border-[#FF671A] bg-white p-6 space-y-4 shadow-lg"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-[#171717]">
              Request: {requestTarget.title}
            </h3>
            <button
              type="button"
              onClick={() => setRequestTarget(null)}
              className="text-xs font-semibold text-[#777777] cursor-pointer"
            >
              Close
            </button>
          </div>
          <input
            required
            value={reqNote}
            onChange={(e) => setReqNote(e.target.value)}
            placeholder="Message to owner (when you'd like to pick it up)..."
            className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Pickup Date</label>
              <input
                type="date"
                value={pickupDate}
                onChange={(e) => setPickupDate(e.target.value)}
                className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3 py-2 text-sm"
              />
            </div>
            {requestTarget.exchangeType === 'lend' && (
              <div>
                <label className="block text-xs font-semibold mb-1">Expected Return Date</label>
                <input
                  type="date"
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3 py-2 text-sm"
                />
              </div>
            )}
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[#FF671A] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            Send Request
          </button>
        </form>
      )}

      {/* Listings Grid */}
      {loading ? (
        <div className="py-10 text-center text-sm text-[#777777]">Loading community resources...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {resources.map((item) => {
            const isOwner = item.owner?._id === user?.id;
            return (
              <div
                key={item.id}
                className="rounded-3xl border border-[#F0E5DE] bg-white p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[#FFF0E6] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#FF671A]">
                      {item.exchangeType}
                    </span>
                    <span className="rounded-full bg-[#FFF9F5] border border-[#F0E5DE] px-2.5 py-0.5 text-[11px] font-semibold">
                      {item.status}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#171717] flex items-center gap-2">
                    <Package className="w-4 h-4 text-[#FF671A] shrink-0" />
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#777777]">
                    {item.category} · {item.location?.areaName}
                    {item.distanceKm !== undefined ? ` (~${item.distanceKm} km)` : ''}
                  </p>
                  <p className="text-sm text-[#252525]/85">{item.description}</p>
                </div>

                <div className="pt-3 border-t border-[#F0E5DE] flex items-center justify-between">
                  <span className="text-xs text-[#777777]">By {item.owner?.name}</span>
                  {!isOwner && ['Available', 'Requested'].includes(item.status) && (
                    <button
                      type="button"
                      onClick={() => setRequestTarget(item)}
                      className="rounded-xl bg-[#171717] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#FF671A] transition-colors cursor-pointer"
                    >
                      Request Item
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* My Exchange Requests Tracking */}
      {myRequests.length > 0 && (
        <section className="rounded-3xl border border-[#F0E5DE] bg-white p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#171717]">
            Resource Exchange Tracking
          </h3>
          <div className="space-y-3">
            {myRequests.map((req) => {
              const isOwner = req.ownerId?._id === user?.id;
              return (
                <div
                  key={req._id}
                  className="rounded-2xl border border-[#F0E5DE] bg-[#FFF9F5] p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-[#171717]">
                      {req.resourceId?.title} ({req.status})
                    </p>
                    <p className="text-xs text-[#777777]">
                      {isOwner
                        ? `Requested by ${req.requesterId?.name}`
                        : `Owner: ${req.ownerId?.name}`}{' '}
                      {req.pickupDate ? `· Pickup: ${req.pickupDate}` : ''}
                      {req.returnDate ? ` · Return: ${req.returnDate}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {isOwner && req.status === 'Pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleReqStatus(req._id, 'Approved')}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#269B65] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReqStatus(req._id, 'Rejected')}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#F0E5DE] bg-white px-3 py-1.5 text-xs font-semibold text-[#DC4C4C] cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Reject
                        </button>
                      </>
                    )}
                    {isOwner && req.status === 'Approved' && (
                      <button
                        type="button"
                        onClick={() => handleReqStatus(req._id, 'PickedUp')}
                        className="rounded-xl bg-[#171717] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                      >
                        Mark Picked Up
                      </button>
                    )}
                    {isOwner && req.status === 'PickedUp' && (
                      <button
                        type="button"
                        onClick={() =>
                          handleReqStatus(
                            req._id,
                            req.resourceId?.exchangeType === 'lend' ? 'Returned' : 'Completed'
                          )
                        }
                        className="rounded-xl bg-[#FF671A] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                      >
                        {req.resourceId?.exchangeType === 'lend' ? 'Mark Returned' : 'Complete'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
