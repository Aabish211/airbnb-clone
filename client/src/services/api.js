import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const AUTH_UNAUTHORIZED_EVENT = 'stayscape:unauthorized';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('stayscape_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const url = error.config?.url || '';
      if (!url.includes('/auth/login') && !url.includes('/auth/register')) {
        const hadSession = Boolean(
          localStorage.getItem('stayscape_token') ||
            localStorage.getItem('stayscape_user')
        );
        localStorage.removeItem('stayscape_token');
        localStorage.removeItem('stayscape_user');
        if (hadSession && typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));
        }
      }
    }
    return Promise.reject(error);
  }
);
