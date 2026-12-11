import { api } from '../../../lib/api.js';

export const authService = {
  async login({ identifier, password }) {
    const response = await api.post('/users/login', { identifier, password });
    return response.data?.data?.user;
  },

  async getProfile() {
    const response = await api.get('/users/profile');
    return response.data?.data;
  },

  async logout() {
    await api.post('/users/logout');
    return null;
  },

  async changePassword({ currentPassword, newPassword }) {
    const response = await api.patch('/users/change-password', {
      currentPassword,
      newPassword,
    });
    return response.data;
  },

  async updateAvatar(file) {
    const formData = new FormData();
    formData.append('avatar', file);
    const response = await api.patch('/users/edit-profile', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data?.data;
  },
};
