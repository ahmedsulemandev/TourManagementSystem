import api from './api';

export const getAdminPayments = async (filters = {}) => {
  const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== '' && value !== null && value !== undefined));
  const { data } = await api.get('/admin/payments', { params });
  return data.items;
};

export const createAdminPayment = async (payment) => {
  const { data } = await api.post('/admin/payments', payment);
  return data.payment;
};

export const updateAdminPayment = async (paymentId, payment) => {
  const { data } = await api.put('/admin/payments/' + encodeURIComponent(paymentId), payment);
  return data.payment;
};

export const deleteAdminPayment = async (paymentId) => {
  const { data } = await api.delete('/admin/payments/' + encodeURIComponent(paymentId));
  return data;
};
