import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, REFRESH_STORAGE_KEY, TOKEN_STORAGE_KEY } from '../lib/api';
import { connectSocket, disconnectSocket } from '../lib/socket';

export type UserRole = 'Citizen' | 'Volunteer' | 'Community Organizer' | 'Admin/Moderator';

export interface AppUser {
  id: string;
  name: string;
  email: string;
  bio: string;
  profileImage: string;
  skills: string[];
  interests: string[];
  languages: string[];
  availability: {
    days: string[];
    timeSlots: string[];
    categories: string[];
    discoveryEnabled: boolean;
  };
  serviceRadiusKm: number;
  location: {
    type: 'Point';
    coordinates: [number, number];
    areaName?: string;
  };
  role: UserRole;
  accountStatus: 'active' | 'restricted' | 'suspended';
  verificationStatus: {
    emailVerified: boolean;
    phoneVerified: boolean;
    identityVerified: boolean;
  };
  preferences: {
    publicProfile: boolean;
    shareApproximateLocation: boolean;
    consentContactSharing: boolean;
    emailNotifications: boolean;
    inAppNotifications: boolean;
    preferredLanguage: string;
  };
  blockedUsers?: string[];
}

interface AuthContextValue {
  user: AppUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AppUser>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    role?: 'Citizen' | 'Volunteer' | 'Community Organizer';
    areaName?: string;
    skills?: string[];
    languages?: string[];
  }) => Promise<AppUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<AppUser | null>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get<{ user: AppUser }>('/auth/me');
      setUser(res.data.user);
      connectSocket();
    } catch {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(REFRESH_STORAGE_KEY);
      setUser(null);
      disconnectSocket();
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string): Promise<AppUser> => {
    const res = await api.post<{
      accessToken: string;
      refreshToken: string;
      user: AppUser;
    }>('/auth/login', { email, password });

    localStorage.setItem(TOKEN_STORAGE_KEY, res.data.accessToken);
    localStorage.setItem(REFRESH_STORAGE_KEY, res.data.refreshToken);
    setUser(res.data.user);
    connectSocket();
    return res.data.user;
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    role?: 'Citizen' | 'Volunteer' | 'Community Organizer';
    areaName?: string;
    skills?: string[];
    languages?: string[];
  }): Promise<AppUser> => {
    const res = await api.post<{
      accessToken: string;
      refreshToken: string;
      user: AppUser;
    }>('/auth/register', payload);

    localStorage.setItem(TOKEN_STORAGE_KEY, res.data.accessToken);
    localStorage.setItem(REFRESH_STORAGE_KEY, res.data.refreshToken);
    setUser(res.data.user);
    connectSocket();
    return res.data.user;
  };

  const logout = async (): Promise<void> => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Clear local session regardless
    }
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(REFRESH_STORAGE_KEY);
    disconnectSocket();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, refreshUser, setUser }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
