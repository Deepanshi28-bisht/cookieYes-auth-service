import axiosClient from './axiosClient';

// The websites this account manages. Each one has its own publicId
// (the data-site-id in the banner snippet) and its own banner.
export const sitesApi = {
  list: () => axiosClient.get('/sites'),
  create: (payload) => axiosClient.post('/sites', payload), // { url, name? }
  get: (siteId) => axiosClient.get(`/sites/${siteId}`),
  update: (siteId, payload) => axiosClient.patch(`/sites/${siteId}`, payload), // any of { name, url, status }
  remove: (siteId) => axiosClient.delete(`/sites/${siteId}`),
};