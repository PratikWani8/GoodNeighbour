import React, { useCallback, useEffect, useState } from 'react';
import { Shield, Users, Flag, FileText } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api';

interface AdminUser {
  _id: string;
  name: string;
  email: string;
  role: string;
  accountStatus: 'active' | 'restricted' | 'suspended';
}

interface AdminReport {
  _id: string;
  targetType: string;
  targetId: string;
  reason: string;
  details: string;
  status: string;
  reporterId?: { name: string; email: string };
}

interface AuditItem {
  _id: string;
  action: string;
  targetType: string;
  targetId: string;
  createdAt: string;
  actorId?: { name: string; role: string };
}

export const AdminPage: React.FC = () => {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [logs, setLogs] = useState<AuditItem[]>([]);
  const [tab, setTab] = useState<'users' | 'reports' | 'logs'>('users');
  const [message, setMessage] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [uRes, rRes, lRes] = await Promise.all([
        api.get<{ users: AdminUser[] }>('/admin/users'),
        api.get<{ reports: AdminReport[] }>('/admin/reports'),
        api.get<{ logs: AuditItem[] }>('/admin/audit-logs'),
      ]);
      setUsers(uRes.data.users);
      setReports(rRes.data.reports);
      setLogs(lRes.data.logs);
    } catch (err) {
      setMessage(getApiErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const updateUserStatus = async (
    userId: string,
    accountStatus: 'active' | 'restricted' | 'suspended'
  ) => {
    try {
      await api.patch(`/admin/users/${userId}/status`, { accountStatus });
      await loadAll();
      setMessage(`User status updated to ${accountStatus}.`);
    } catch (err) {
      setMessage(getApiErrorMessage(err));
    }
  };

  const updateReportStatus = async (
    reportId: string,
    status: 'Under Review' | 'Resolved' | 'Dismissed'
  ) => {
    try {
      await api.patch(`/admin/reports/${reportId}`, {
        status,
        moderatorNotes: `Updated to ${status} by moderator.`,
      });
      await loadAll();
      setMessage(`Report marked ${status}.`);
    } catch (err) {
      setMessage(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-[#F0E5DE] bg-[#171717] text-white p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Shield className="w-7 h-7 text-[#FF671A]" />
          <div>
            <h2 className="font-display text-xl font-bold">Admin &amp; Moderation Console</h2>
            <p className="text-xs text-white/70">
              Role-protected management of users, safety reports, and immutable audit logs.
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {[
            { id: 'users', label: `Users (${users.length})`, icon: Users },
            { id: 'reports', label: `Reports (${reports.length})`, icon: Flag },
            { id: 'logs', label: `Audit Logs (${logs.length})`, icon: FileText },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                  tab === t.id ? 'bg-[#FF671A] text-white' : 'bg-white/10 text-white/80'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {message && (
        <div className="rounded-xl bg-[#FFF0E6] border border-[#FF671A]/30 px-4 py-2.5 text-xs font-semibold text-[#171717]">
          {message}
        </div>
      )}

      {tab === 'users' && (
        <div className="rounded-3xl border border-[#F0E5DE] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FFF9F5] border-b border-[#F0E5DE] text-[#777777] uppercase">
                <tr>
                  <th className="p-4">Name</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E5DE]">
                {users.map((u) => (
                  <tr key={u._id}>
                    <td className="p-4 font-bold text-[#171717]">{u.name}</td>
                    <td className="p-4 text-[#777777]">{u.email}</td>
                    <td className="p-4">{u.role}</td>
                    <td className="p-4 font-semibold">{u.accountStatus}</td>
                    <td className="p-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() => updateUserStatus(u._id, 'active')}
                        className="rounded-lg bg-[#269B65]/10 text-[#269B65] px-2.5 py-1 font-semibold cursor-pointer"
                      >
                        Active
                      </button>
                      <button
                        type="button"
                        onClick={() => updateUserStatus(u._id, 'restricted')}
                        className="rounded-lg bg-amber-100 text-amber-800 px-2.5 py-1 font-semibold cursor-pointer"
                      >
                        Restrict
                      </button>
                      <button
                        type="button"
                        onClick={() => updateUserStatus(u._id, 'suspended')}
                        className="rounded-lg bg-red-100 text-red-700 px-2.5 py-1 font-semibold cursor-pointer"
                      >
                        Suspend
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'reports' && (
        <div className="space-y-3">
          {reports.map((r) => (
            <div
              key={r._id}
              className="rounded-2xl border border-[#F0E5DE] bg-white p-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#171717]">
                  [{r.targetType}] {r.reason} · <span className="text-[#FF671A]">{r.status}</span>
                </p>
                <p className="text-xs text-[#777777]">
                  Reported by {r.reporterId?.name || 'Member'} · {r.details}
                </p>
              </div>
              <div className="flex gap-2">
                {(['Under Review', 'Resolved', 'Dismissed'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => updateReportStatus(r._id, status)}
                    className="rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3 py-1.5 text-xs font-semibold hover:border-[#FF671A] cursor-pointer"
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'logs' && (
        <div className="rounded-3xl border border-[#F0E5DE] bg-white p-5 space-y-2.5">
          {logs.map((log) => (
            <div
              key={log._id}
              className="rounded-xl bg-[#FFF9F5] border border-[#F0E5DE] px-4 py-2.5 flex items-center justify-between text-xs"
            >
              <span>
                <strong className="text-[#171717]">{log.action}</strong> ({log.targetType}) by{' '}
                {log.actorId?.name || 'System'}
              </span>
              <span className="text-[#777777]">
                {new Date(log.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
