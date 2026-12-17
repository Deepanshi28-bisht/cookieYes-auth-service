import axiosClient from './axiosClient';

export const cookiesApi = {
  getCookies: (siteId) => axiosClient.get(`/sites/${siteId}/cookies`),
  createCookie: (siteId, payload) => axiosClient.post(`/sites/${siteId}/cookies`, payload),
};
