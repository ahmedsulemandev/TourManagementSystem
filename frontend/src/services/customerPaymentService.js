import api from './api';

export const getMyPayments = async () => {
  const { data } = await api.get('/customer/payments');
  return data.payments;
};
