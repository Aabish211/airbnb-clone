import { api } from './api';

export const authService = {
  async register(payload) {
    const { data } = await api.post('/auth/register', payload);
    return data;
  },

  async login(payload) {
    const { data } = await api.post('/auth/login', payload);
    return data;
  },

  async getMe() {
    const { data } = await api.get('/auth/me');
    return data;
  },

  async logout() {
    const { data } = await api.post('/auth/logout');
    return data;
  },

  async becomeHost() {
    const { data } = await api.post('/auth/become-host');
    return data;
  },

  async updateProfile(payload) {
    const { data } = await api.put('/users/profile', payload);
    return data;
  },
};
