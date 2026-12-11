import { createAsyncThunk } from '@reduxjs/toolkit';
import { authService } from './service/authService.js';

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async (credentials, { rejectWithValue }) => {
    try {
      return await authService.login(credentials);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to sign in'));
    }
  },
);

export const restoreSession = createAsyncThunk(
  'auth/restoreSession',
  async (_, { rejectWithValue }) => {
    try {
      return await authService.getProfile();
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Session expired'));
    }
  },
);

export const logoutUser = createAsyncThunk(
  'auth/logoutUser',
  async (_, { rejectWithValue }) => {
    try {
      await authService.logout();
      return null;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to log out'));
    }
  },
);

export const changePassword = createAsyncThunk(
  'auth/changePassword',
  async (payload, { rejectWithValue }) => {
    try {
      return await authService.changePassword(payload);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to change password'));
    }
  },
);

export const updateAvatar = createAsyncThunk(
  'auth/updateAvatar',
  async (file, { rejectWithValue }) => {
    try {
      return await authService.updateAvatar(file);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to update avatar'));
    }
  },
);
