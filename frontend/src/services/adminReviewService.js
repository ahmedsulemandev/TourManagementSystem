import api from './api';

const cleanParams = (filters) => Object.fromEntries(
  Object.entries(filters).filter(([, value]) => value !== '' && value !== null && value !== undefined)
);

export const getAdminReviews = async (filters = {}) => {
  const { data } = await api.get('/admin/reviews', { params: cleanParams(filters) });
  return data.items;
};

export const getAdminReviewFilters = async () => {
  const { data } = await api.get('/admin/reviews/filters');
  return data.filters;
};

export const getAdminReviewById = async (reviewId) => {
  const { data } = await api.get('/admin/reviews/' + encodeURIComponent(reviewId));
  return data.review;
};
