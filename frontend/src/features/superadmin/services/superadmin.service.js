import { api } from "../../../lib/api.js";

const PAGE_SIZE = 10;

export const superadminService = {
  async getOrganizations(page = 1) {
    const response = await api.get("/organizations", {
      params: { page, limit: PAGE_SIZE },
    });
    return response.data.data;
  },

  async getProperties(page = 1) {
    const response = await api.get("/properties", {
      params: { page, limit: PAGE_SIZE },
    });
    return response.data.data;
  },

  async createOwner(payload) {
    const response = await api.post("/users/owners", payload);
    return response.data.data;
  },

  async updateOrganizationStatus(id, status) {
    const response = await api.patch(`/organizations/${id}/status`, { status });
    return response.data.data;
  },

  async updatePropertyStatus(id, status) {
    const response = await api.patch(`/properties/${id}/status`, { status });
    return response.data.data;
  },
};
