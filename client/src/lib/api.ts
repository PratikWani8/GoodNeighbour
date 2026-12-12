import axios from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export const SOCKET_BASE_URL =
  import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export const MAP_TILE_URL =
  import.meta.env.VITE_MAP_TILE_URL ||
  'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

export const TOKEN_STORAGE_KEY = 'gn_access_token';
export const REFRESH_STORAGE_KEY = 'gn_refresh_token';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as typeof error.config & { _retry?: boolean };
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      const refreshToken = localStorage.getItem(REFRESH_STORAGE_KEY);
      if (refreshToken) {
        originalRequest._retry = true;
        if (!refreshPromise) {
          refreshPromise = axios
            .post<{ accessToken: string }>(`${API_BASE_URL}/auth/refresh`, { refreshToken })
            .then((res) => {
              localStorage.setItem(TOKEN_STORAGE_KEY, res.data.accessToken);
              return res.data.accessToken;
            })
            .catch(() => {
              localStorage.removeItem(TOKEN_STORAGE_KEY);
              localStorage.removeItem(REFRESH_STORAGE_KEY);
              return null;
            })
            .finally(() => {
              refreshPromise = null;
            });
        }
        const newToken = await refreshPromise;
        if (newToken) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return api(originalRequest);
        }
      }
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(err: unknown, fallback = 'Something went wrong.'): string {
  if (axios.isAxiosError(err)) {
    const msg = (err.response?.data as { message?: string } | undefined)?.message;
    if (msg) return msg;
    if (err.code === 'ERR_NETWORK') {
      return 'Unable to reach the GoodNeighbour server. Please check that the backend is running.';
    }
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
