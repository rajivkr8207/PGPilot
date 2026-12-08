import { createAsyncThunk } from "@reduxjs/toolkit";
import { authService } from "./services/auth.service.js";

function getErrorMessage(error) {
  return error.response?.data?.message || error.message || "Something went wrong.";
}

export const restoreSession = createAsyncThunk(
  "auth/restoreSession",
  async (_, { rejectWithValue }) => {
    try {
      return await authService.getProfile();
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const login = createAsyncThunk(
  "auth/login",
  async (credentials, { rejectWithValue }) => {
    try {
      return await authService.login(credentials);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const registerAccount = createAsyncThunk(
  "auth/registerAccount",
  async (registration, { rejectWithValue }) => {
    try {
      return await authService.register(registration);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const logout = createAsyncThunk(
  "auth/logout",
  async (_, { rejectWithValue }) => {
    try {
      await authService.logout();
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);
