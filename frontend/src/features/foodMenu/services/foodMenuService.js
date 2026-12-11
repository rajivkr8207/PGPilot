import { api } from '../../../lib/api.js';

export const foodMenuService = {
  async getPgs(params = {}) {
    const res = await api.get('/pgs', { params });
    return res.data?.data;
  },

  async getMenus(params = {}) {
    const res = await api.get('/food-menus', { params });
    return res.data?.data;
  },

  async createMenu(payload) {
    const res = await api.post('/food-menus', payload);
    return res.data?.data;
  },

  async updateMenu(menuId, payload) {
    const res = await api.patch(`/food-menus/${menuId}`, payload);
    return res.data?.data;
  },

  async deleteMenu(menuId) {
    await api.delete(`/food-menus/${menuId}`);
    return menuId;
  },
};
