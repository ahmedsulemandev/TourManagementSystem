import api from './api';

export const getAdminCustomers = async (search = '') => {
  const { data } = await api.get('/admin/customers', { params: search ? { search } : {} });
  return data.items;
};

export const getAdminCustomerById = async (customerId) => {
  const { data } = await api.get('/admin/customers/' + encodeURIComponent(customerId));
  return data.customer;
};

export const updateAdminCustomer = async (customerId, customer) => {
  const { data } = await api.put('/admin/customers/' + encodeURIComponent(customerId), customer);
  return data.customer;
};
