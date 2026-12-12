import React, { useEffect, useState } from 'react';
import { ShieldCheck, AlertTriangle, Flag, Lock } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api';

interface ReportRecord {
  _id: string;
  targetType: string;
  targetId: string;
  reason: string;
  status: string;
  createdAt: string;
}

export const TrustSafetyPage: React.FC = () => {
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [targetType, setTargetType] = useState<'User' | 'HelpRequest' | 'Resource' | 'CommunityEvent' | 'Message'>('HelpRequest');
  const [targetId, setTargetId] = useState('');
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadReports = async () => {
    try {
      const res = await api.get<{ reports: ReportRecord[] }>('/reports/mine');
      setReports(res.data.reports);
    } catch {
      // Ignore initial empty state error
    }
  };

  useEffect(() => {
    void loadReports();
  }, []);

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    try {
      await api.post('/reports', { targetType, targetId, reason, details });
      setTargetId('');
      setReason('');
      setDetails('');
      await loadReports();
      setStatusMsg('Safety report submitted for human moderator review.');
    } catch (err) {
      setStatusMsg(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Safety Guidelines */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            icon: ShieldCheck,
            title: 'Safe Meeting Guidance',
            body: 'Meet in well-lit public areas when possible, share plans with a trusted family member, and keep coordination inside GoodNeighbour messaging.',
          },
          {
            icon: Lock,
            title: 'Consent-Based Privacy',
            body: 'Only approximate neighbourhood coordinates appear publicly. Phone numbers or exact meeting points are shared only when you explicitly consent.',
          },
          {
            icon: AlertTriangle,
            title: 'Non-Emergency Scope',
            body: 'GoodNeighbour is not an emergency service or a substitute for licensed medical, legal, or trade professionals. Minors must have guardian supervision.',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="rounded-3xl border border-[#F0E5DE] bg-white p-6 space-y-2.5"
            >
              <div className="h-10 w-10 rounded-xl bg-[#FFF0E6] text-[#FF671A] flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="font-display text-base font-bold text-[#171717]">{card.title}</h3>
              <p className="text-xs text-[#777777] leading-relaxed">{card.body}</p>
            </div>
          );
        })}
      </div>

      {/* Report Submission Form */}
      <form
        onSubmit={handleReportSubmit}
        className="rounded-3xl border border-[#F0E5DE] bg-white p-6 space-y-4"
      >
        <h2 className="font-display text-lg font-bold text-[#171717] flex items-center gap-2">
          <Flag className="w-5 h-5 text-[#FF671A]" />
          Report Concerning Behaviour or Content
        </h2>
        <p className="text-xs text-[#777777]">
          Reports are reviewed by human moderators—no user is automatically banned solely by an AI score.
        </p>

        {statusMsg && (
          <div className="rounded-xl bg-[#FFF0E6] px-4 py-2.5 text-xs font-semibold text-[#171717]">
            {statusMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Target Type</label>
            <select
              value={targetType}
              onChange={(e) => setTargetType(e.target.value as typeof targetType)}
              className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
            >
              <option value="HelpRequest">Help Request</option>
              <option value="User">User Profile</option>
              <option value="Resource">Resource Listing</option>
              <option value="CommunityEvent">Community Event</option>
              <option value="Message">Message</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Record / Reference ID</label>
            <input
              required
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              placeholder="Paste ObjectId of user, request, or item"
              className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Reason</label>
          <input
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Spam, unsafe request, harassment"
            className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Details</label>
          <textarea
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Share helpful context for moderators..."
            className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
          />
        </div>

        <button
          type="submit"
          className="rounded-xl bg-[#FF671A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#E9560D] cursor-pointer"
        >
          Submit Report
        </button>
      </form>

      {/* Submitted Reports */}
      <section className="rounded-3xl border border-[#F0E5DE] bg-white p-6 space-y-3">
        <h3 className="font-display text-base font-bold text-[#171717]">
          My Submitted Reports ({reports.length})
        </h3>
        {reports.length === 0 ? (
          <p className="text-xs text-[#777777]">You have not submitted any reports.</p>
        ) : (
          reports.map((r) => (
            <div
              key={r._id}
              className="rounded-2xl border border-[#F0E5DE] bg-[#FFF9F5] p-3.5 flex items-center justify-between text-xs"
            >
              <div>
                <p className="font-bold text-[#171717]">
                  {r.targetType}: {r.reason}
                </p>
                <p className="text-[#777777]">
                  Submitted {new Date(r.createdAt).toLocaleDateString()}
                </p>
              </div>
              <span className="rounded-full bg-white border border-[#F0E5DE] px-3 py-1 font-semibold">
                {r.status}
              </span>
            </div>
          ))
        )}
      </section>
    </div>
  );
};
