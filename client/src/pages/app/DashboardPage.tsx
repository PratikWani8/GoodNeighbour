import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  RefreshCw,
  Plus,
  HandHelping,
  Package,
  MapPin,
  Calendar,
  Sparkles,
  CheckCircle2,
  Clock,
  Users,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api, getApiErrorMessage } from '../../lib/api';

interface DashboardData {
  profileCompletion: number;
  stats: {
    totalRequestsCreated: number;
    completedRequestsCount: number;
    activeVolunteerApps: number;
    activeAssistanceRequests: number;
  };
  myActiveRequests: Array<{
    _id: string;
    title: string;
    category: string;
    status: string;
    preferredDate: string;
  }>;
  nearbyOpportunities: Array<{
    id: string;
    title: string;
    category: string;
    urgency: string;
    distanceKm: number;
    createdBy?: { name: string };
  }>;
  recommendedVolunteers: Array<{
    id: string;
    name: string;
    skills: string[];
    languages: string[];
    areaName: string;
    distanceKm: number;
  }>;
  recentResources: Array<{
    _id: string;
    title: string;
    category: string;
    exchangeType: string;
    owner?: { name: string };
  }>;
  upcomingEvents: Array<{
    _id: string;
    title: string;
    date: string;
    startTime: string;
    category: string;
  }>;
  recentNotifications: Array<{
    _id: string;
    title: string;
    body: string;
    read: boolean;
  }>;
}

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ dashboard: DashboardData }>('/analytics/dashboard');
      setData(res.data.dashboard);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-32 rounded-3xl bg-white border border-[#F0E5DE]" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((k) => (
            <div key={k} className="h-28 rounded-2xl bg-white border border-[#F0E5DE]" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64 rounded-3xl bg-white border border-[#F0E5DE]" />
          <div className="h-64 rounded-3xl bg-white border border-[#F0E5DE]" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-3xl border border-red-200 bg-white p-8 text-center space-y-4">
        <AlertCircle className="w-8 h-8 text-[#DC4C4C] mx-auto" />
        <p className="text-sm font-semibold text-[#171717]">
          {error || 'Dashboard could not be loaded.'}
        </p>
        <button
          type="button"
          onClick={fetchDashboard}
          className="inline-flex items-center gap-2 rounded-xl bg-[#FF671A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#E9560D] cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Welcome & Profile Completion */}
      <section className="rounded-3xl border border-[#F0E5DE] bg-white p-6 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#FFF0E6] px-3 py-1 text-xs font-bold text-[#FF671A]">
            <Sparkles className="w-3.5 h-3.5" />
            {user?.location?.areaName || 'Local Neighbourhood'}
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#171717]">
            Welcome back, {user?.name}
          </h2>
          <p className="text-sm text-[#777777]">
            Live overview of your neighbourhood assistance requests, nearby volunteer opportunities, and shared items.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
          <div className="rounded-2xl bg-[#FFF9F5] border border-[#F0E5DE] px-4 py-3 min-w-[200px]">
            <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
              <span className="text-[#252525]">Profile completion</span>
              <span className="text-[#FF671A]">{data.profileCompletion}%</span>
            </div>
            <div className="h-2 rounded-full bg-[#F0E5DE] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#FF671A] transition-all"
                style={{ width: `${data.profileCompletion}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={fetchDashboard}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-4 py-3 text-xs font-semibold text-[#252525] hover:border-[#FF671A]/40 hover:text-[#FF671A] cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>
      </section>

      {/* Quick Actions */}
      <section className="flex flex-wrap gap-3">
        {[
          { label: 'Request Help', to: '/app/requests?create=1', icon: Plus, primary: true },
          { label: 'Offer Help', to: '/app/requests', icon: HandHelping, primary: false },
          { label: 'Share a Resource', to: '/app/resources?create=1', icon: Package, primary: false },
          { label: 'Neighborhood Map', to: '/app/map', icon: MapPin, primary: false },
          { label: 'Create Event', to: '/app/events?create=1', icon: Calendar, primary: false },
        ].map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.label}
              to={action.to}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                action.primary
                  ? 'bg-[#FF671A] text-white shadow-sm shadow-[#FF671A]/20 hover:bg-[#E9560D]'
                  : 'bg-white border border-[#F0E5DE] text-[#252525] hover:border-[#FF671A]/40 hover:text-[#FF671A]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {action.label}
            </Link>
          );
        })}
      </section>

      {/* Live Stats Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Requests Created',
            value: data.stats.totalRequestsCreated,
            icon: HandHelping,
          },
          {
            label: 'Completed Assistance',
            value: data.stats.completedRequestsCount,
            icon: CheckCircle2,
          },
          {
            label: 'Active Volunteer Apps',
            value: data.stats.activeVolunteerApps,
            icon: Users,
          },
          {
            label: 'My Active Requests',
            value: data.stats.activeAssistanceRequests,
            icon: Clock,
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-[#F0E5DE] bg-white p-5 flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-medium text-[#777777]">{stat.label}</p>
                <p className="mt-1 font-display text-3xl font-extrabold text-[#171717]">
                  {stat.value}
                </p>
              </div>
              <div className="h-11 w-11 rounded-2xl bg-[#FFF0E6] text-[#FF671A] flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </section>

      {/* Main Content Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Nearby Opportunities */}
        <section className="lg:col-span-7 rounded-3xl border border-[#F0E5DE] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-[#171717]">
              Nearby Help Opportunities
            </h3>
            <Link to="/app/requests" className="text-xs font-semibold text-[#FF671A] hover:underline">
              Browse all →
            </Link>
          </div>
          {data.nearbyOpportunities.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#777777]">
              No open requests nearby right now. Check back soon or invite neighbours!
            </p>
          ) : (
            <div className="space-y-3">
              {data.nearbyOpportunities.slice(0, 4).map((req) => (
                <Link
                  key={req.id}
                  to={`/app/requests?id=${req.id}`}
                  className="block rounded-2xl border border-[#F0E5DE] bg-[#FFF9F5]/70 p-4 hover:border-[#FF671A]/40 hover:bg-white transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#FFF0E6] px-2.5 py-0.5 text-[11px] font-semibold text-[#FF671A]">
                      {req.category}
                    </span>
                    <span className="text-xs text-[#777777]">~{req.distanceKm} km away</span>
                  </div>
                  <p className="mt-2 font-semibold text-sm text-[#171717]">{req.title}</p>
                  <p className="mt-1 text-xs text-[#777777]">
                    Posted by {req.createdBy?.name || 'Neighbour'} · Urgency: {req.urgency}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Recommended Volunteers */}
        <section className="lg:col-span-5 rounded-3xl border border-[#F0E5DE] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-[#171717]">
              Opted-In Volunteers Nearby
            </h3>
            <Link to="/app/volunteers" className="text-xs font-semibold text-[#FF671A] hover:underline">
              Find volunteers →
            </Link>
          </div>
          {data.recommendedVolunteers.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#777777]">
              No opted-in volunteers found yet.
            </p>
          ) : (
            <div className="space-y-3">
              {data.recommendedVolunteers.slice(0, 4).map((vol) => (
                <div
                  key={vol.id}
                  className="rounded-2xl border border-[#F0E5DE] bg-[#FFF9F5]/70 p-3.5 flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-[#171717]">{vol.name}</p>
                    <p className="text-xs text-[#777777]">
                      {vol.areaName} · ~{vol.distanceKm} km
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {vol.skills.slice(0, 3).map((s) => (
                        <span
                          key={s}
                          className="rounded-md bg-white border border-[#F0E5DE] px-2 py-0.5 text-[10px] font-medium text-[#252525]"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Resources */}
        <section className="lg:col-span-6 rounded-3xl border border-[#F0E5DE] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-[#171717]">
              Recent Community Resources
            </h3>
            <Link to="/app/resources" className="text-xs font-semibold text-[#FF671A] hover:underline">
              Explore items →
            </Link>
          </div>
          {data.recentResources.length === 0 ? (
            <p className="py-4 text-sm text-[#777777]">No resources listed yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {data.recentResources.map((item) => (
                <div
                  key={item._id}
                  className="rounded-2xl border border-[#F0E5DE] bg-[#FFF9F5]/70 p-4"
                >
                  <span className="text-[11px] font-bold uppercase text-[#FF671A]">
                    {item.exchangeType}
                  </span>
                  <p className="mt-1 text-sm font-bold text-[#171717] truncate">{item.title}</p>
                  <p className="text-xs text-[#777777]">{item.category}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Upcoming Events */}
        <section className="lg:col-span-6 rounded-3xl border border-[#F0E5DE] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-[#171717]">
              Upcoming Community Events
            </h3>
            <Link to="/app/events" className="text-xs font-semibold text-[#FF671A] hover:underline">
              All events →
            </Link>
          </div>
          {data.upcomingEvents.length === 0 ? (
            <p className="py-4 text-sm text-[#777777]">No upcoming events scheduled.</p>
          ) : (
            <div className="space-y-3">
              {data.upcomingEvents.map((ev) => (
                <Link
                  key={ev._id}
                  to="/app/events"
                  className="flex items-center justify-between rounded-2xl border border-[#F0E5DE] bg-[#FFF9F5]/70 p-3.5 hover:border-[#FF671A]/40"
                >
                  <div>
                    <p className="text-sm font-bold text-[#171717]">{ev.title}</p>
                    <p className="text-xs text-[#777777]">{ev.category}</p>
                  </div>
                  <div className="text-right text-xs font-semibold text-[#FF671A]">
                    {ev.date}
                    <span className="block text-[11px] text-[#777777] font-normal">
                      {ev.startTime}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
