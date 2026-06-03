import axios from 'axios';
import { useAuthStore } from '../store/authStore';

// Determine the base URL depending on environment
const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

export const apiClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 1. Request Interceptor: Attach the JWT token automatically
apiClient.interceptors.request.use(
  (config) => {
    // Get the token directly from Zustand state
    const token = useAuthStore.getState().token;
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 2. Response Interceptor: Handle global errors (like token expiration)
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      // If the backend says the token is invalid/expired, log the user out instantly
      useAuthStore.getState().logout();
      window.location.href = '/auth'; // Force redirect
    }
    return Promise.reject(error);
  }
);