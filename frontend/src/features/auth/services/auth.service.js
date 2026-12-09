import { api } from "../../../lib/api.js";

const getResponseData = (response) => response.data?.data;

const registrationEndpoints = {
  owner: "/users/owners",
  manager: "/users/managers",
};

export const authService = {
  async login({ identifier, password }) {
    const credentials = { password, identifier };
    const response = await api.post("/users/login", credentials);
    return getResponseData(response)?.user;
  },

  async register({ accountType, ...payload }) {
    const endpoint = registrationEndpoints[accountType];
    if (!endpoint) {
      throw new Error("Choose an owner or manager account type.");
    }
    const response = await api.post(endpoint, payload);
    return getResponseData(response);
  },

  async getProfile() {
    const response = await api.get("/users/profile");
    return getResponseData(response);
  },

  async logout() {
    await api.post("/users/logout");
  },
};