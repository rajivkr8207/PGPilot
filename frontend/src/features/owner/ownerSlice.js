import { createSlice } from "@reduxjs/toolkit";
import { fetchOwnerDashboard } from "./ownerThunks.js";

const initialState = {
  organization: null,
  properties: [],
  propertyCount: 0,
  bedCount: 0,
  occupiedBedCount: 0,
  tenants: [],
  activeTenantCount: 0,
  rents: [],
  currentMonthRentCount: 0,
  billingMonth: null,
  billingYear: null,
  status: "idle",
  error: null,
};

const ownerSlice = createSlice({
  name: "owner",
  initialState,
  reducers: {},
  extraReducers(builder) {
    builder
      .addCase(fetchOwnerDashboard.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchOwnerDashboard.fulfilled, (state, action) => {
        Object.assign(state, action.payload);
        state.status = "succeeded";
        state.error = null;
      })
      .addCase(fetchOwnerDashboard.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || action.error.message;
      });
  },
});

export default ownerSlice.reducer;
