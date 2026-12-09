import { createSlice } from "@reduxjs/toolkit";
import { fetchManagerDashboard } from "./managerThunks.js";

const initialState = {
  assignments: [],
  properties: [],
  activeTenantCount: 0,
  complaints: [],
  openComplaintCount: 0,
  readings: [],
  status: "idle",
  error: null,
};

const managerSlice = createSlice({
  name: "manager",
  initialState,
  reducers: {},
  extraReducers(builder) {
    builder
      .addCase(fetchManagerDashboard.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchManagerDashboard.fulfilled, (state, action) => {
        Object.assign(state, action.payload);
        state.status = "succeeded";
        state.error = null;
      })
      .addCase(fetchManagerDashboard.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || action.error.message;
      });
  },
});

export default managerSlice.reducer;
