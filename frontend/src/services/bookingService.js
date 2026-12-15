import api from './api';

export const createBooking = async ({ tourId, numPersons }) => {
  const { data } = await api.post('/bookings', {
    TourID: tourId,
    NumPersons: numPersons
  });
  return data.booking;
};

export const getMyBookings = async () => {
  const { data } = await api.get('/bookings/my');
  return data.bookings;
};

export const getMyBookingSummary = async () => {
  const { data } = await api.get('/bookings/my/summary');
  return data.summaries;
};
