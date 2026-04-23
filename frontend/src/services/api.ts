import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

// Create a single axios instance with interceptors for auth
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor — automatically attach JWT token
api.interceptors.request.use((config) => {
  const stored = localStorage.getItem('astranet_auth');
  if (stored) {
    try {
      const { token } = JSON.parse(stored);
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Invalid stored data, ignore
    }
  }
  return config;
});

// Response interceptor — handle 401 globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('astranet_auth');
      // Only redirect if not already on login/register
      if (!window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/register')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: (username: string, email: string, password: string) =>
    api.post('/auth/register', { username, email, password }),

  login: (username: string, password: string) =>
    api.post('/auth/login', { username, password }),
};

export interface ScanCreatePayload {
  targetUrl: string;
  depth?: number;
  threads?: number;
  profile_id?: string;
  headers?: string;
  cookies?: string;
  login_macro?: string;
  engines?: string;
}

export const scanApi = {
  create: (payload: ScanCreatePayload) =>
    api.post('/scan', payload),

  list: () =>
    api.get('/scan'),

  get: (jobId: string) =>
    api.get(`/scan/${jobId}`),
};

export const reportApi = {
  get: (jobId: string, format: 'pdf' | 'html' = 'html') =>
    api.get(`/report/${jobId}?format=${format}`, {
      responseType: format === 'pdf' ? 'blob' : 'text',
    }),
};

export default api;