import { api } from '../../../lib/api.js';

export const billingService = {
  async getRents(params = {}) {
    const res = await api.get('/rents', { params });
    return res.data?.data;
  },
  async createRent(payload) {
    const res = await api.post('/rents', payload);
    return res.data?.data;
  },
  async recordRentPayment(rentId, payload) {
    const res = await api.patch(`/rents/${rentId}/pay`, payload);
    return res.data?.data;
  },

  async getMeterReadings(params = {}) {
    const res = await api.get('/meter-readings', { params });
    return res.data?.data;
  },
  async createMeterReading(payload) {
    const res = await api.post('/meter-readings', payload);
    return res.data?.data;
  },

  async getElectricBills(params = {}) {
    const res = await api.get('/electric-bills', { params });
    return res.data?.data;
  },
  async createElectricBill(payload) {
    const res = await api.post('/electric-bills', payload);
    return res.data?.data;
  },

  async getPayments(params = {}) {
    const res = await api.get('/payments', { params });
    return res.data?.data;
  },
  async createPayment(payload) {
    const res = await api.post('/payments', payload);
    return res.data?.data;
  },

  async getTenants(params = {}) {
    const res = await api.get('/tenants', { params });
    return res.data?.data;
  },
  async getRooms(params = {}) {
    const res = await api.get('/rooms', { params });
    return res.data?.data;
  },
};
