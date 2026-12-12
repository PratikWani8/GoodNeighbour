import React, { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { api, getApiErrorMessage } from '../../lib/api';

interface AnalyticsResponse {
  rangeDays: number;
  metrics: {
    totalMembers: number;
    activeVolunteers: number;
    requestsCreated: number;
    requestsCompleted: number;
    fulfillmentRate: number;
    avgResolutionHours: number;
    resourcesShared: number;
    resourceExchangesCompleted: number;
    totalEvents: number;
    totalEventParticipation: number;
    repeatParticipationCount: number;
    unfulfilledNeeds: number;
  };
  charts: {
    requestsOverTime: Array<{ date: string; created: number; completed: number }>;
    categoryDistribution: Array<{ category: string; count: number }>;
    resourceTrends: Array<{ date: string; count: number }>;
    eventParticipation: Array<{ title: string; participants: number; capacity: number }>;
  };
}

export const ImpactDashboardPage: React.FC = () => {
  const [days, setDays] = useState('30');
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<AnalyticsResponse>('/analytics/community', {
        params: { days },
      });
      setData(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  if (loading) {
    return <div className="py-12 text-center text-sm text-[#777777]">Loading community analytics...</div>;
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-6 text-sm text-red-700">
        {error || 'Analytics unavailable.'}
      </div>
    );
  }

  const m = data.metrics;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#171717]">
            Live Platform Impact Analytics
          </h2>
          <p className="text-xs text-[#777777]">
            Computed directly from live MongoDB records (clearly separate from public landing page demo illustrations).
          </p>
        </div>

        <select
          value={days}
          onChange={(e) => setDays(e.target.value)}
          className="rounded-xl border border-[#F0E5DE] bg-white px-3.5 py-2 text-xs font-semibold"
        >
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
          <option value="365">Last 365 days</option>
        </select>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {[
          { label: 'Registered Members', value: m.totalMembers },
          { label: 'Active Volunteers', value: m.activeVolunteers },
          { label: 'Requests Created', value: m.requestsCreated },
          { label: 'Requests Completed', value: m.requestsCompleted },
          { label: 'Fulfillment Rate', value: `${m.fulfillmentRate}%` },
          { label: 'Avg Resolution Time', value: `${m.avgResolutionHours} hrs` },
          { label: 'Resources Shared', value: m.resourcesShared },
          { label: 'Exchanges Completed', value: m.resourceExchangesCompleted },
          { label: 'Community Events', value: m.totalEvents },
          { label: 'Event Participation', value: m.totalEventParticipation },
          { label: 'Repeat Helpers', value: m.repeatParticipationCount },
          { label: 'Unfulfilled Needs', value: m.unfulfilledNeeds },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-[#F0E5DE] bg-white p-4"
          >
            <p className="text-xs text-[#777777]">{kpi.label}</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-[#171717]">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-3xl border border-[#F0E5DE] bg-white p-6">
          <h3 className="font-display text-base font-bold text-[#171717] mb-4">
            Requests Created vs. Completed
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.charts.requestsOverTime}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0E5DE" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="created"
                  stroke="#FF671A"
                  fill="#FFF0E6"
                  name="Created"
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  stroke="#269B65"
                  fill="#269B65"
                  fillOpacity={0.2}
                  name="Completed"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-3xl border border-[#F0E5DE] bg-white p-6">
          <h3 className="font-display text-base font-bold text-[#171717] mb-4">
            Request Category Distribution
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.categoryDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0E5DE" />
                <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#FF671A" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-3xl border border-[#F0E5DE] bg-white p-6">
          <h3 className="font-display text-base font-bold text-[#171717] mb-4">
            Resource Sharing Trends
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.charts.resourceTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0E5DE" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="#171717"
                  fill="#171717"
                  fillOpacity={0.12}
                  name="Resources Listed"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-3xl border border-[#F0E5DE] bg-white p-6">
          <h3 className="font-display text-base font-bold text-[#171717] mb-4">
            Event Participation
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.eventParticipation}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0E5DE" />
                <XAxis dataKey="title" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="participants" fill="#269B65" radius={[8, 8, 0, 0]} name="Registered" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
