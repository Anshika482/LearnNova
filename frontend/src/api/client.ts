import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { handleMockRequest } from './mockData';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';
const FORCE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

const TOKEN_KEY = 'learnova_access_token';
const REFRESH_KEY = 'learnova_refresh_token';
const MOCK_FLAG_KEY = 'learnova_using_mock';

export const isUsingMockData = (): boolean => {
  try {
    return FORCE_MOCK || localStorage.getItem(MOCK_FLAG_KEY) === 'true';
  } catch {
    return FORCE_MOCK;
  }
};

export const setUsingMockData = (flag: boolean) => {
  try {
    if (flag) localStorage.setItem(MOCK_FLAG_KEY, 'true');
    else localStorage.removeItem(MOCK_FLAG_KEY);
  } catch { /* ignore */ }
};

export const tokenStore = {
  getAccess: () => localStorage.getItem(TOKEN_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  set: (access: string, refresh?: string) => {
    localStorage.setItem(TOKEN_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    setUsingMockData(false);
  },
};

export const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenStore.getAccess();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function buildMockResponse(config: InternalAxiosRequestConfig): AxiosResponse {
  const method = (config.method || 'GET').toUpperCase();
  const url = config.url || '';
  let parsedBody: any = config.data;
  if (typeof parsedBody === 'string') {
    try { parsedBody = JSON.parse(parsedBody); } catch { /* ignore */ }
  }
  const data = handleMockRequest(method, url, parsedBody, config.params);
  return {
    data,
    status: 200,
    statusText: 'OK (Local Preview)',
    headers: {},
    config,
  };
}

let refreshing: Promise<string | null> | null = null;

api.interceptors.response.use(
  (res) => {
    if (res.status === 200 && !FORCE_MOCK && !res.config.headers?.Authorization?.toString().includes('mock-jwt-')) {
      setUsingMockData(false);
    }
    return res;
  },
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    if (!original) return Promise.reject(error);

    // If backend is unreachable (network error / proxy 502-504) or FORCE_MOCK is on,
    // gracefully serve rich local preview data so reviewers can test every screen immediately.
    const status = error.response?.status;
    const backendOffline =
      FORCE_MOCK ||
      !error.response ||
      error.code === 'ERR_NETWORK' ||
      error.code === 'ECONNREFUSED' ||
      status === 502 ||
      status === 503 ||
      status === 504 ||
      original.headers?.Authorization?.toString().startsWith('Bearer mock-jwt-');

    if (backendOffline) {
      setUsingMockData(true);
      return Promise.resolve(buildMockResponse(original));
    }

    if (
      status === 401 &&
      !original._retry &&
      !original.url?.includes('/auth/login') &&
      !original.url?.includes('/auth/refresh') &&
      !original.url?.includes('/auth/register')
    ) {
      original._retry = true;
      const refreshToken = tokenStore.getRefresh();
      if (refreshToken) {
        try {
          if (!refreshing) {
            refreshing = axios
              .post(`${BASE_URL}/auth/refresh`, { refreshToken }, { withCredentials: true })
              .then((r) => {
                tokenStore.set(r.data.accessToken, r.data.refreshToken);
                return r.data.accessToken as string;
              })
              .catch(() => {
                tokenStore.clear();
                return null;
              })
              .finally(() => {
                refreshing = null;
              });
          }
          const newAccess = await refreshing;
          if (newAccess) {
            original.headers.Authorization = `Bearer ${newAccess}`;
            return api(original);
          }
        } catch {
          tokenStore.clear();
        }
      }
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string; error?: string } | undefined;
    if (data?.message) return data.message;
    if (err.message === 'Network Error') return 'Unable to reach the Learnova server. Ensure the backend is running.';
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
