import axios from 'axios';

const api = axios.create({
  // A build can point the app at another backend (e.g. staging) by setting NEXT_PUBLIC_API_BASE_URL.
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || 'https://rice-mill-kongos-backend.onrender.com',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 60000, 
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

export default api;