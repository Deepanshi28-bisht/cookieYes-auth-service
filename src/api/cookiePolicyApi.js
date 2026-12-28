import axiosClient from './axiosClient';

// The Cookie Policy tab's details: { companyName, contactEmail, effectiveDate: 'YYYY-MM-DD' }.
export const cookiePolicyApi = {
  get: (siteId) => axiosClient.get(`/sites/${siteId}/cookie-policy`),
  update: (siteId, policy) => axiosClient.put(`/sites/${siteId}/cookie-policy`, policy),
};
