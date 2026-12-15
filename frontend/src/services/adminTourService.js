import api from './api';

export const getAdminTours = async (filters = {}) => {
  const params = Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== '' && value !== null && value !== undefined)
  );
  const { data } = await api.get('/admin/tours', { params });
  return data.items;
};

export const getTourLookups = async () => {
  const { data } = await api.get('/admin/tour-lookups');
  return data.lookups;
};

export const createAdminTour = async (tour) => {
  const { data } = await api.post('/admin/tours', tour);
  return data.tour;
};

export const updateAdminTour = async (tourId, tour) => {
  const { data } = await api.put(`/admin/tours/${encodeURIComponent(tourId)}`, tour);
  return data.tour;
};

export const deleteAdminTour = async (tourId) => {
  const { data } = await api.delete(`/admin/tours/${encodeURIComponent(tourId)}`);
  return data;
};
