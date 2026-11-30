import axiosClient from './axiosClient';

// Thin wrappers around the auth endpoints — keeps the raw axios/endpoint
// details out of components and context.
export const authApi = {
  register: (payload) => axiosClient.post('/register', payload),
  login: (payload) => axiosClient.post('/login', payload),
  logout: () => axiosClient.post('/logout'),
  getMe: () => axiosClient.get('/me'),
  forgotPassword: (payload) => axiosClient.post('/forgot-password', payload),
  resetPassword: (token, payload) => axiosClient.post(`/reset-password/${token}`, payload),
};
