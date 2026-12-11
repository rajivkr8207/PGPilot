import { api } from '../../../lib/api.js';

export const ownerService = {
  async getPgs(params = {}) {
    const res = await api.get('/pgs', { params });
    return res.data?.data;
  },

  async createPg(payload) {
    const res = await api.post('/pgs', payload);
    return res.data?.data;
  },

  async updatePg(pgId, payload) {
    const res = await api.patch(`/pgs/${pgId}`, payload);
    return res.data?.data;
  },

  async getManagers(params = {}) {
    const res = await api.get('/users', { params });
    return res.data?.data;
  },

  async createManagerAccount(managerPayload) {
    const res = await api.post('/users/managers', { manager: managerPayload });
    return res.data?.data?.manager;
  },

  async getManagerAssignments(params = {}) {
    const res = await api.get('/manager-assignments', { params });
    return res.data?.data;
  },

  async createManagerAssignment(payload) {
    const res = await api.post('/manager-assignments', payload);
    return res.data?.data;
  },

  async updateManagerAssignment(assignmentId, payload) {
    const res = await api.patch(`/manager-assignments/${assignmentId}`, payload);
    return res.data?.data;
  },

  async getRooms(params = {}) {
    const res = await api.get('/rooms', { params });
    return res.data?.data;
  },

  async getTenants(params = {}) {
    const res = await api.get('/tenants', { params });
    return res.data?.data;
  },

  async getRents(params = {}) {
    const res = await api.get('/rents', { params });
    return res.data?.data;
  },

  async getComplaints(params = {}) {
    const res = await api.get('/complaints', { params });
    return res.data?.data;
  },
};
