import api from './api';

export const getAdminDashboard = async () => {
  const { data } = await api.get('/admin/dashboard');
  return data;
};

export const getStaffDashboard = async () => {
  const { data } = await api.get('/staff/dashboard');
  return data;
};

export const getWorkspaceResource = async (role, resource) => {
  const prefix = role === 'Staff' ? '/staff' : '/admin';
  const { data } = await api.get(`${prefix}/${resource}`);
  return data.items;
};
