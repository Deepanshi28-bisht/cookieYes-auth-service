import axiosClient from './axiosClient';

export const categoriesApi = {
  getCategories: () => axiosClient.get('/categories'),
  updateCategory: (id, payload) => axiosClient.post(`/categories/${id}`, payload),
};
