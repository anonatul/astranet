import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const API_URL = '/api';

export const useApi = () => {
  const { token } = useAuth();

  const api = axios.create({
    baseURL: API_URL,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }

  return api;
};

export const authApi = {
  register: (username: string, email: string, password: string) =>
    axios.post(`${API_URL}/auth/register`, { username, email, password }),

  login: (username: string, password: string) =>
    axios.post(`${API_URL}/auth/login`, { username, password }),
};

export const scanApi = {
  create: (targetUrl: string, depth?: number, threads?: number) =>
    axios.post(
      `${API_URL}/scan`,
      { targetUrl, depth, threads },
      {
        headers: { Authorization: `Bearer ${localStorage.getItem('astranet_auth') ? JSON.parse(localStorage.getItem('astranet_auth')!).token : ''}` },
      }
    ),

  get: (jobId: string) =>
    axios.get(`${API_URL}/scan/${jobId}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('astranet_auth') ? JSON.parse(localStorage.getItem('astranet_auth')!).token : ''}` },
    }),
};

export const reportApi = {
  get: (jobId: string, format: 'pdf' | 'html' = 'html') =>
    axios.get(`${API_URL}/report/${jobId}?format=${format}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('astranet_auth') ? JSON.parse(localStorage.getItem('astranet_auth')!).token : ''}` },
      responseType: format === 'pdf' ? 'blob' : 'text',
    }),
};