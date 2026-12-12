import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Save, KeyRound, Trash2, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api, getApiErrorMessage } from '../../lib/api';

const DAYS_LIST = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const SLOTS_LIST = ['Morning', 'Afternoon', 'Evening'];

export const SettingsPage: React.FC = () => {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [areaName, setAreaName] = useState(user?.location?.areaName || '');
  const [skills, setSkills] = useState((user?.skills || []).join(', '));
  const [interests, setInterests] = useState((user?.interests || []).join(', '));
  const [languages, setLanguages] = useState((user?.languages || ['English']).join(', '));

  const [days, setDays] = useState<string[]>(user?.availability?.days || []);
  const [timeSlots, setTimeSlots] = useState<string[]>(user?.availability?.timeSlots || []);
  const [serviceRadiusKm, setServiceRadiusKm] = useState(user?.serviceRadiusKm || 5);
  const [discoveryEnabled, setDiscoveryEnabled] = useState(
    user?.availability?.discoveryEnabled ?? true
  );

  const [publicProfile, setPublicProfile] = useState(user?.preferences?.publicProfile ?? true);
  const [shareApproximateLocation, setShareApproximateLocation] = useState(
    user?.preferences?.shareApproximateLocation ?? true
  );
  const [consentContactSharing, setConsentContactSharing] = useState(
    user?.preferences?.consentContactSharing ?? false
  );
  const [inAppNotifications, setInAppNotifications] = useState(
    user?.preferences?.inAppNotifications ?? true
  );

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const toggleItem = (list: string[], value: string, setter: (v: string[]) => void) => {
    setter(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await api.patch<{ user: typeof user }>('/users/me', {
        name,
        bio,
        skills: skills.split(',').map((s) => s.trim()).filter(Boolean),
        interests: interests.split(',').map((s) => s.trim()).filter(Boolean),
        languages: languages.split(',').map((s) => s.trim()).filter(Boolean),
        serviceRadiusKm: Number(serviceRadiusKm),
        location: {
          coordinates: user?.location?.coordinates || [72.8777, 19.076],
          areaName,
        },
        availability: {
          days,
          timeSlots,
          categories: user?.availability?.categories || [],
          discoveryEnabled,
        },
        preferences: {
          publicProfile,
          shareApproximateLocation,
          consentContactSharing,
          inAppNotifications,
          emailNotifications: user?.preferences?.emailNotifications ?? true,
          preferredLanguage: user?.preferences?.preferredLanguage || 'English',
        },
      });
      setUser(res.data.user);
      setStatusMsg('Profile, volunteer availability, and privacy settings saved.');
    } catch (err) {
      setStatusMsg(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('avatar', file);
    try {
      const res = await api.post<{ profileImage: string }>('/users/me/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (user) {
        setUser({ ...user, profileImage: res.data.profileImage });
      }
      setStatusMsg('Profile image updated.');
    } catch (err) {
      setStatusMsg(getApiErrorMessage(err));
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setStatusMsg('Password updated successfully.');
    } catch (err) {
      setStatusMsg(getApiErrorMessage(err));
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('Are you sure you want to permanently delete your GoodNeighbour account?')) {
      return;
    }
    try {
      await api.delete('/auth/account');
      await logout();
      navigate('/');
    } catch (err) {
      setStatusMsg(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {statusMsg && (
        <div className="rounded-xl border border-[#FF671A]/30 bg-[#FFF0E6] px-4 py-3 text-xs font-semibold text-[#171717]">
          {statusMsg}
        </div>
      )}

      {/* Profile, Volunteer Preferences & Privacy */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-3xl border border-[#F0E5DE] bg-white p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#F0E5DE]">
          <div>
            <h2 className="font-display text-xl font-bold text-[#171717]">
              Profile &amp; Volunteer Preferences
            </h2>
            <p className="text-xs text-[#777777]">
              Manage how neighbours see your profile, skills, and availability.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-4 py-2 text-xs font-semibold text-[#252525] hover:border-[#FF671A] cursor-pointer">
            <Upload className="w-4 h-4 text-[#FF671A]" />
            Upload Photo
            <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Display Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Neighbourhood Area</label>
            <input
              value={areaName}
              onChange={(e) => setAreaName(e.target.value)}
              className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Bio</label>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Share a short introduction..."
            className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Skills (comma separated)</label>
            <input
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              placeholder="Algebra, Gardening, Repairs"
              className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Interests</label>
            <input
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              placeholder="Tutoring, Sustainability"
              className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Languages</label>
            <input
              value={languages}
              onChange={(e) => setLanguages(e.target.value)}
              placeholder="English, Hindi, Marathi"
              className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        {/* Availability */}
        <div className="space-y-3 pt-3 border-t border-[#F0E5DE]">
          <h3 className="font-display text-sm font-bold text-[#171717]">Available Days &amp; Slots</h3>
          <div className="flex flex-wrap gap-2">
            {DAYS_LIST.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => toggleItem(days, d, setDays)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  days.includes(d)
                    ? 'bg-[#FF671A] text-white'
                    : 'bg-[#FFF9F5] border border-[#F0E5DE] text-[#252525]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {SLOTS_LIST.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => toggleItem(timeSlots, slot, setTimeSlots)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  timeSlots.includes(slot)
                    ? 'bg-[#171717] text-white'
                    : 'bg-[#FFF9F5] border border-[#F0E5DE] text-[#252525]'
                }`}
              >
                {slot}
              </button>
            ))}
            <div className="ml-auto flex items-center gap-2 text-xs">
              <span className="font-semibold">Service Radius:</span>
              <input
                type="number"
                min={1}
                max={50}
                value={serviceRadiusKm}
                onChange={(e) => setServiceRadiusKm(Number(e.target.value))}
                className="w-16 rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-2 py-1 text-center"
              />
              <span>km</span>
            </div>
          </div>
        </div>

        {/* Privacy Controls */}
        <div className="space-y-2.5 pt-3 border-t border-[#F0E5DE] text-xs">
          <h3 className="font-display text-sm font-bold text-[#171717]">Privacy &amp; Discovery</h3>
          {[
            {
              label: 'Enable volunteer discovery (appear in matching recommendations)',
              checked: discoveryEnabled,
              onChange: setDiscoveryEnabled,
            },
            {
              label: 'Public profile visibility for neighbours',
              checked: publicProfile,
              onChange: setPublicProfile,
            },
            {
              label: 'Share approximate location only on map',
              checked: shareApproximateLocation,
              onChange: setShareApproximateLocation,
            },
            {
              label: 'Allow consent-based contact sharing on accepted requests',
              checked: consentContactSharing,
              onChange: setConsentContactSharing,
            },
            {
              label: 'Enable real-time in-app notifications',
              checked: inAppNotifications,
              onChange: setInAppNotifications,
            },
          ].map((opt) => (
            <label key={opt.label} className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={opt.checked}
                onChange={(e) => opt.onChange(e.target.checked)}
                className="accent-[#FF671A] h-4 w-4"
              />
              <span className="text-[#252525]">{opt.label}</span>
            </label>
          ))}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#FF671A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#E9560D] cursor-pointer"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save Changes
        </button>
      </form>

      {/* Account Security & Deletion */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form
          onSubmit={handlePasswordChange}
          className="rounded-3xl border border-[#F0E5DE] bg-white p-6 space-y-3"
        >
          <h3 className="font-display text-base font-bold text-[#171717] flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#FF671A]" />
            Change Password
          </h3>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current password"
            className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (min 6 characters)"
            className="w-full rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#171717] px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
          >
            Update Password
          </button>
        </form>

        <div className="rounded-3xl border border-red-200 bg-white p-6 flex flex-col justify-between space-y-4">
          <div>
            <h3 className="font-display text-base font-bold text-[#DC4C4C]">Account Deletion</h3>
            <p className="mt-1 text-xs text-[#777777]">
              Permanently remove your profile and sign out of all active sessions.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDeleteAccount}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-[#DC4C4C] hover:bg-red-100 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Delete My Account
          </button>
        </div>
      </div>
    </div>
  );
};
