import { createAsyncThunk } from "@reduxjs/toolkit";
import { ownerService } from "./services/owner.service.js";

function getErrorMessage(error) {
  return error.response?.data?.message || error.message || "Unable to load your dashboard.";
}

export const fetchOwnerDashboard = createAsyncThunk(
  "owner/fetchDashboard",
  async (_, { rejectWithValue }) => {
    try {
      return await ownerService.getDashboard();
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);
