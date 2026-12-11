import { createSlice } from '@reduxjs/toolkit';
import {
  createElectricBillRecord,
  createMeterReadingRecord,
  createRentRecord,
  fetchBillingData,
  payRentRecord,
  recordManualPayment,
} from './billingThunk.js';

const initialState = {
  rents: [],
  bills: [],
  readings: [],
  payments: [],
  tenants: [],
  rooms: [],
  loading: false,
  actionLoading: false,
  error: null,
};

const billingSlice = createSlice({
  name: 'billing',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchBillingData.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBillingData.fulfilled, (state, action) => {
        state.loading = false;
        Object.assign(state, action.payload);
      })
      .addCase(fetchBillingData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    for (const thunk of [
      createRentRecord,
      payRentRecord,
      createMeterReadingRecord,
      createElectricBillRecord,
      recordManualPayment,
    ]) {
      builder
        .addCase(thunk.pending, (state) => {
          state.actionLoading = true;
          state.error = null;
        })
        .addCase(thunk.fulfilled, (state) => {
          state.actionLoading = false;
        })
        .addCase(thunk.rejected, (state, action) => {
          state.actionLoading = false;
          state.error = action.payload;
        });
    }
  },
});

export default billingSlice.reducer;
