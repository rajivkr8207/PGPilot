import { api } from '../../../lib/api.js';

export const complaintsService = {
  async getComplaints(params = {}) {
    const res = await api.get('/complaints', { params });
    return res.data?.data;
  },

  async updateComplaint(complaintId, payload) {
    const res = await api.patch(`/complaints/${complaintId}`, payload);
    return res.data?.data;
  },
};
