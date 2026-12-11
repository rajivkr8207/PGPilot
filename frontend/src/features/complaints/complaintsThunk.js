import { createAsyncThunk } from '@reduxjs/toolkit';
import { complaintsService } from './services/complaintsService.js';

const getErr = (error, fallback) => error?.response?.data?.message || error?.message || fallback;

export const fetchComplaints = createAsyncThunk(
  'complaints/fetchAll',
  async (params = {}, { rejectWithValue }) => {
    try {
      return await complaintsService.getComplaints(params);
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to load complaints'));
    }
  },
);

export const updateComplaint = createAsyncThunk(
  'complaints/update',
  async ({ complaintId, payload }, { rejectWithValue }) => {
    try {
      return await complaintsService.updateComplaint(complaintId, payload);
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to update complaint'));
    }
  },
);
