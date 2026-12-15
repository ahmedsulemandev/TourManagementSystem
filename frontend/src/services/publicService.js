import api from './api';

export const getDestinations = async () => {
  const { data } = await api.get('/destinations');
  return data.destinations;
};

export const getTours = async (filters = {}) => {
  const params = Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== '' && value !== null && value !== undefined)
  );
  const { data } = await api.get('/tours', { params });
  return data.tours;
};

export const getTourById = async (tourId) => {
  const { data } = await api.get(`/tours/${encodeURIComponent(tourId)}`);
  return data.tour;
};

export const getErrorMessage = (error) => {
  if (error.response?.data?.message) return error.response.data.message;
  if (!error.response) return 'We couldn’t reach MountainMate. Please check your connection and try again.';
  return 'We couldn’t load this information. Please try again.';
};
