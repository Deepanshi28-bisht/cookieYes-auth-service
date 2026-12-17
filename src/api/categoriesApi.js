import axiosClient from './axiosClient';

export const categoriesApi = {
  getCategories: (siteId) => axiosClient.get(`/sites/${siteId}/categories`),
  updateCategory: (siteId, id, payload) => axiosClient.post(`/sites/${siteId}/categories/${id}`, payload),
};
