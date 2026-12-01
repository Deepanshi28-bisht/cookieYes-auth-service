import axiosClient from './axiosClient';

export const cookiesApi = {
  getCookies: () => axiosClient.get('/cookies'),
  createCookie: (payload) => axiosClient.post('/cookies', payload),
};
