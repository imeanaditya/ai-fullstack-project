import axios from 'axios';
import toast from 'react-hot-toast';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.message || 'An error occurred';
    
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    
    // Don't show toast for certain endpoints
    const skipToast = error.config?.skipErrorToast;
    if (!skipToast) {
      toast.error(message);
    }
    
    return Promise.reject(error);
  }
);

// Auth API calls
export const authAPI = {
  register: async (userData) => {
    const response = await api.post('/auth/register', userData);
    return response.data;
  },
  
  login: async (credentials) => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },
  
  getProfile: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  }
};

// AI API calls
export const aiAPI = {
  generateChat: async (prompt, options = {}) => {
    const response = await api.post('/ai/chat', {
      prompt,
      ...options
    });
    return response.data;
  },
  
  getHistory: async (params = {}) => {
    const response = await api.get('/ai/history', { params });
    return response.data;
  },
  
  getResponse: async (id) => {
    const response = await api.get(`/ai/${id}`);
    return response.data;
  },
  
  deleteResponse: async (id) => {
    const response = await api.delete(`/ai/${id}`);
    return response.data;
  },
  
  rateResponse: async (id, rating) => {
    const response = await api.put(`/ai/${id}/rate`, { rating });
    return response.data;
  }
};

export default api;

// User API calls
export const userAPI = {
  updateProfile: async (profileData) => {
    const response = await api.put('/users/profile', profileData);
    return response.data;
  },
  
  getStats: async () => {
    const response = await api.get('/users/stats');
    return response.data;
  }
};