import api from './api';

const paramsOf = (filters) => Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== '' && value !== null && value !== undefined));

export const getStaffBookings = async (filters = {}) => (await api.get('/staff/bookings', { params: paramsOf(filters) })).data.items;
export const getStaffBookingFilters = async () => (await api.get('/staff/bookings/filters')).data.filters;
export const getStaffBookingById = async (bookingId) => (await api.get(`/staff/bookings/${encodeURIComponent(bookingId)}`)).data.booking;
export const getStaffReviews = async (filters = {}) => (await api.get('/staff/reviews', { params: paramsOf(filters) })).data.items;
export const getStaffReviewFilters = async () => (await api.get('/staff/reviews/filters')).data.filters;
export const getStaffReviewById = async (reviewId) => (await api.get(`/staff/reviews/${encodeURIComponent(reviewId)}`)).data.review;
