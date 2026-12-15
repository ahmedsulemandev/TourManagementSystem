import api from './api';

export const getAdminDestinations = async (search = '') => {
  const { data } = await api.get('/admin/destinations', { params: search ? { search } : {} });
  return data.items;
};

export const createAdminDestination = async (destination) => {
  const { data } = await api.post('/admin/destinations', destination);
  return data.destination;
};

export const updateAdminDestination = async (destId, destination) => {
  const { data } = await api.put(`/admin/destinations/${encodeURIComponent(destId)}`, destination);
  return data.destination;
};

export const deleteAdminDestination = async (destId) => {
  const { data } = await api.delete(`/admin/destinations/${encodeURIComponent(destId)}`);
  return data;
};
