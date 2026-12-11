import { api } from '../../../lib/api.js';

export const roomsService = {
  async getPgs(params = {}) {
    const res = await api.get('/pgs', { params });
    return res.data?.data;
  },

  async getRooms(params = {}) {
    const res = await api.get('/rooms', { params });
    return res.data?.data;
  },

  async createRoom(payload) {
    const res = await api.post('/rooms', payload);
    return res.data?.data;
  },

  async updateRoomStatus(roomId, status) {
    const res = await api.patch(`/rooms/${roomId}/status`, { status });
    return res.data?.data;
  },

  async createBed(payload) {
    const res = await api.post('/beds', payload);
    return res.data?.data;
  },

  async updateBed(bedId, payload) {
    const res = await api.patch(`/beds/${bedId}`, payload);
    return res.data?.data;
  },
};
