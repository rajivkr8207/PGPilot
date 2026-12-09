import axios from "axios";
import { Config } from "../config/config";

const apiurl = `${Config.backendUrl}/api/v1`;
export const api = axios.create({
  baseURL: apiurl,
  timeout: 5000,
  withCredentials: true,
});

let authStore;
let refreshPromise;

export function bindAuthStore(store) {
  authStore = store;
}

function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(
        `${apiurl}/users/refresh-token`,
        {},
        {
          timeout: 60000,
          withCredentials: true,
          headers: { "Content-Type": "application/json" },
        },
      )
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    const isLoginRequest = request?.url?.includes("/users/login");
    if (
      error.response?.status !== 401 ||
      !request ||
      request._retry ||
      isLoginRequest
    ) {
      return Promise.reject(error);
    }

    request._retry = true;
    try {
      await refreshAccessToken();
      return api(request);
    } catch (refreshError) {
      authStore?.dispatch({ type: "auth/clearAuth" });
      return Promise.reject(refreshError);
    }
  },
);