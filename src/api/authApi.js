import axiosClient from './axiosClient';

// Thin wrappers around the auth endpoints — keeps the raw axios/endpoint
// details out of components and context.
export const authApi = {
  register: (payload) => axiosClient.post('/auth/register', payload),
  login: (payload) => axiosClient.post('/auth/login', payload),
  logout: () => axiosClient.post('/auth/logout'),
  getMe: () => axiosClient.get('/auth/me'),
  forgotPassword: (payload) => axiosClient.post('/auth/forgot-password', payload),
  resetPassword: (token, payload) => axiosClient.post(`/auth/reset-password/${token}`, payload),
};
