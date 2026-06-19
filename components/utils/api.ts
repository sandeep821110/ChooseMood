import axios from 'axios';
import storage from './storage';
import { store } from '../../redux/store';
import { logoutUser, refreshAccessToken } from '../../redux/authSlice';
import { API } from './config';

const api = axios.create({
  withCredentials: true,
});

let refreshPromise: Promise<any> | null = null;

api.interceptors.request.use(
  async (config) => {
    if (config.headers.Authorization) {
      return config;
    }
    const token = await storage.getStringAsync('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      if (!refreshPromise) {
        refreshPromise = store.dispatch(refreshAccessToken()).unwrap().catch(() => {
          store.dispatch(logoutUser() as any);
          throw error;
        }).finally(() => {
          refreshPromise = null;
        });
      }

      try {
        const result = await refreshPromise;
        const newToken = result.token;
        if (newToken) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return api(originalRequest);
        }
      } catch {
        // refresh failed, logout already dispatched
      }
    }

    return Promise.reject(error);
  }
);

export default api;
