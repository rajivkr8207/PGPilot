import { createAsyncThunk } from "@reduxjs/toolkit";
import { managerService } from "./services/manager.service.js";

function getErrorMessage(error) {
  return error.response?.data?.message || error.message || "Unable to load your operations.";
}

export const fetchManagerDashboard = createAsyncThunk(
  "manager/fetchDashboard",
  async (_, { rejectWithValue }) => {
    try {
      return await managerService.getDashboard();
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);
