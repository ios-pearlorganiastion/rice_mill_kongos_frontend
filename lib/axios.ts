import axios from 'axios';

const api = axios.create({
  // A build can point the app at another backend (e.g. staging) by setting NEXT_PUBLIC_API_BASE_URL.
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || 'https://rice-mill-kongos-backend.onrender.com',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000, 
});

// Request Interceptor
api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('access_token');
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor for 401 Session Expiry
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (typeof window !== 'undefined' && error.response?.status === 401) {
      if (!window.location.pathname.startsWith('/login')) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user_role');
        localStorage.removeItem('user_profile');
        localStorage.removeItem('kognos_role');
        localStorage.removeItem('kognos_user');
        localStorage.removeItem('user_mobile');
        localStorage.removeItem('user_email');
        window.location.assign(new URL('/login', window.location.origin).toString());
      }
    }
    return Promise.reject(error);
  }
);

export default api;