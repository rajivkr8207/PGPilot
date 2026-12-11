import { api } from '../../../lib/api.js';

export const tenantsService = {
  async getTenants(params = {}) {
    const res = await api.get('/tenants', { params });
    return res.data?.data;
  },

  async getPgs(params = {}) {
    const res = await api.get('/pgs', { params });
    return res.data?.data;
  },

  async getRooms(params = {}) {
    const res = await api.get('/rooms', { params });
    return res.data?.data;
  },

  async createTenant(payload) {
    const res = await api.post('/tenants', payload);
    return res.data?.data;
  },

  async updateTenant(tenantId, payload) {
    const res = await api.patch(`/tenants/${tenantId}`, payload);
    return res.data?.data;
  },

  async transferTenant(tenantId, payload) {
    const res = await api.post(`/tenants/${tenantId}/transfer`, payload);
    return res.data?.data;
  },
};
