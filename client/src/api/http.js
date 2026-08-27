import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:4000';

export const http = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

http.interceptors.request.use((config) => {
  const token = localStorage.getItem('fielddock_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const register = (payload) => http.post('/api/auth/register', payload).then((r) => r.data);
export const login = (payload) => http.post('/api/auth/login', payload).then((r) => r.data);
export const fetchMe = () => http.get('/api/auth/me').then((r) => r.data);
export const createHarvestDay = (payload) =>
  http.post('/api/harvest-days', payload).then((r) => r.data);
export const getHarvestDay = (code) =>
  http.get(`/api/harvest-days/${encodeURIComponent(code)}`).then((r) => r.data);
export const fetchRoute = (start, end) =>
  http.post('/api/locations/route', { start, end }).then((r) => r.data);

export { API_BASE };
