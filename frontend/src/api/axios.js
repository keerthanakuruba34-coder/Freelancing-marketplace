import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT from localStorage on every outgoing request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('skillconnect_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Clear stale session automatically on 401 responses outside login/register
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    if (status === 401 && !url.includes('/auth/login') && !url.includes('/auth/register')) {
      localStorage.removeItem('skillconnect_token');
      localStorage.removeItem('skillconnect_user');
      window.dispatchEvent(new Event('skillconnect:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export default api;
