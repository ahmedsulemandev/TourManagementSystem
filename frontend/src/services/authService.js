import api, { AUTH_TOKEN_KEY } from './api';

export const authService = {
  async login(credentials) {
    const { data } = await api.post('/auth/login', credentials);
    return data;
  },

  async register({ name, email, password, phone, city }) {
    const { data } = await api.post('/auth/register', { name, email, password, phone, city });
    return data;
  },

  async getCurrentUser() {
    const { data } = await api.get('/auth/me');
    return data;
  },

  hasStoredToken() {
    return Boolean(window.sessionStorage.getItem(AUTH_TOKEN_KEY));
  },

  storeAccessToken(token) {
    window.sessionStorage.setItem(AUTH_TOKEN_KEY, token);
  },

  clearStoredSession() {
    window.sessionStorage.removeItem(AUTH_TOKEN_KEY);
  },

  async restoreSession() {
    if (!this.hasStoredToken()) return null;
    const { user } = await this.getCurrentUser();
    return user;
  },
};
