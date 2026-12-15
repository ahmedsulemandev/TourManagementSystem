import api from './api';

export const getMyReviews = async () => (await api.get('/reviews/my')).data.reviews;

export const submitCustomerReview = async ({ tourId, rating, comment, confirmDuplicate = false }) => {
  const { data } = await api.post('/reviews', {
    TourID: tourId,
    ReviewRating: rating,
    Comment: comment,
    confirmDuplicate
  });
  return data;
};
