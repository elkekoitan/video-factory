import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

// Auth API
export const auth = {
  register: (data: any) => api.post('/auth/register', data),
  login: (data: any) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
};

// Users API
export const users = {
  getByUsername: (username: string) => api.get(`/users/${username}`),
  updateProfile: (data: any) => api.put('/users/profile', data),
  follow: (username: string) => api.post(`/users/${username}/follow`),
  unfollow: (username: string) => api.delete(`/users/${username}/follow`),
  getFollowers: (username: string) => api.get(`/users/${username}/followers`),
  getFollowing: (username: string) => api.get(`/users/${username}/following`),
  search: (query: string, type?: string) => api.get('/users', { params: { q: query, type } }),
};

// Posts API
export const posts = {
  create: (data: any) => api.post('/posts', data),
  getFeed: (page = 1) => api.get('/posts/feed', { params: { page } }),
  getExplore: (page = 1) => api.get('/posts/explore', { params: { page } }),
  getById: (id: number) => api.get(`/posts/${id}`),
  getByUser: (username: string) => api.get(`/posts/user/${username}`),
  like: (id: number) => api.post(`/posts/${id}/like`),
  unlike: (id: number) => api.delete(`/posts/${id}/like`),
  comment: (id: number, content: string) => api.post(`/posts/${id}/comments`, { content }),
  getComments: (id: number) => api.get(`/posts/${id}/comments`),
  delete: (id: number) => api.delete(`/posts/${id}`),
};

// Subscriptions API
export const subscriptions = {
  subscribe: (data: any) => api.post('/subscriptions', data),
  getMy: () => api.get('/subscriptions/my'),
  getSubscribers: () => api.get('/subscriptions/subscribers'),
  cancel: (id: number) => api.delete(`/subscriptions/${id}`),
  checkStatus: (creatorUsername: string) => api.get(`/subscriptions/check/${creatorUsername}`),
};

// Tips API
export const tips = {
  send: (data: any) => api.post('/tips', data),
  getReceived: () => api.get('/tips/received'),
  getSent: () => api.get('/tips/sent'),
};
