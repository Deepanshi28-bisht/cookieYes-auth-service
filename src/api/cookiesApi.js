import axiosClient from './axiosClient';

export const cookiesApi = {
  getCookies: (siteId) => axiosClient.get(`/sites/${siteId}/cookies`),
  createCookie: (siteId, payload) => axiosClient.post(`/sites/${siteId}/cookies`, payload),
  updateCookie: (siteId, id, payload) => axiosClient.patch(`/sites/${siteId}/cookies/${id}`, payload),
  deleteCookie: (siteId, id) => axiosClient.delete(`/sites/${siteId}/cookies/${id}`),
};
