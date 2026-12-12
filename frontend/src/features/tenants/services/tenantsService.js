import { api } from '../../../lib/api.js';

export const tenantsService = {
  async getMyTenantProfile() {
    const res = await api.get('/tenants/me');
    return res.data?.data;
  },

  async getTenants(params = {}) {
    const res = await api.get('/tenants', { params });
    return res.data?.data;
  },

  async getMyRents(params = {}) {
    const res = await api.get('/rents', { params });
    return res.data?.data;
  },

  async getMyElectricBills(params = {}) {
    const res = await api.get('/electric-bills', { params });
    return res.data?.data;
  },

  async getMyPayments(params = {}) {
    const res = await api.get('/payments', { params });
    return res.data?.data;
  },

  async getMyComplaints(params = {}) {
    const res = await api.get('/complaints', { params });
    return res.data?.data;
  },

  async createComplaint(payload) {
    const res = await api.post('/complaints', payload);
    return res.data?.data;
  },

  async getMyFoodMenus(params = {}) {
    const res = await api.get('/food-menus', { params });
    return res.data?.data;
  },

  async createPaymentOrder(payload) {
    const res = await api.post('/payments/create-order', payload);
    return res.data?.data;
  },

  async verifyPayment(payload) {
    const res = await api.post('/payments/verify', payload);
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
