import api from './api';

export const getAdminBookings = async (filters = {}) => {
  const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== '' && value !== null && value !== undefined));
  const { data } = await api.get('/admin/bookings', { params });
  return data.items;
};

export const getAdminBookingById = async (bookingId) => {
  const { data } = await api.get('/admin/bookings/' + encodeURIComponent(bookingId));
  return data.booking;
};

export const updateAdminBookingStatus = async (bookingId, status) => {
  const { data } = await api.patch('/admin/bookings/' + encodeURIComponent(bookingId) + '/status', { status });
  return data.booking;
};
