import api from './api';

export const getCustomerProfile = async () => (await api.get('/profile')).data.profile;
export const updateCustomerProfile = async (profile) => (await api.put('/profile', profile)).data;
