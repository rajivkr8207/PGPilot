import { api } from '../../../lib/api.js';

export const superadminService = {
  async getUsers(params = {}) {
    const response = await api.get('/users', { params });
    return response.data?.data;
  },

  async createOwner(ownerPayload) {
    const response = await api.post('/users/owners', { owner: ownerPayload });
    return response.data?.data?.owner;
  },

  async updateUserAccount(userId, payload) {
    const response = await api.patch(`/users/accounts/${userId}`, payload);
    return response.data?.data;
  },

  async getPgs(params = {}) {
    const response = await api.get('/pgs', { params });
    return response.data?.data;
  },

  async getManagerAssignments(params = {}) {
    const response = await api.get('/manager-assignments', { params });
    return response.data?.data;
  },

  async getTenants(params = {}) {
    const response = await api.get('/tenants', { params });
    return response.data?.data;
  },

  async getRooms(params = {}) {
    const response = await api.get('/rooms', { params });
    return response.data?.data;
  },
};
