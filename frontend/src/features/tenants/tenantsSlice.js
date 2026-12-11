import { createSlice } from '@reduxjs/toolkit';
import { checkInTenant, fetchTenantsList, transferTenant, updateTenantStatus } from './tenantsThunk.js';

const initialState = {
  tenants: [],
  pgs: [],
  rooms: [],
  pagination: { total: 0, page: 1, limit: 10, totalPages: 0 },
  loading: false,
  actionLoading: false,
  error: null,
};

const tenantsSlice = createSlice({
  name: 'tenants',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchTenantsList.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTenantsList.fulfilled, (state, action) => {
        state.loading = false;
        state.tenants = action.payload.tenants;
        state.pagination = action.payload.pagination;
        state.pgs = action.payload.pgs;
        state.rooms = action.payload.rooms;
      })
      .addCase(fetchTenantsList.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(checkInTenant.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(checkInTenant.fulfilled, (state, action) => {
        state.actionLoading = false;
        if (action.payload) state.tenants = [action.payload, ...state.tenants];
      })
      .addCase(checkInTenant.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      })

      .addCase(updateTenantStatus.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(updateTenantStatus.fulfilled, (state, action) => {
        state.actionLoading = false;
        const updated = action.payload;
        if (updated?._id) {
          state.tenants = state.tenants.map((t) => (t._id === updated._id ? updated : t));
        }
      })
      .addCase(updateTenantStatus.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      })

      .addCase(transferTenant.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(transferTenant.fulfilled, (state, action) => {
        state.actionLoading = false;
        const updated = action.payload;
        if (updated?._id) {
          state.tenants = state.tenants.map((t) => (t._id === updated._id ? updated : t));
        }
      })
      .addCase(transferTenant.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      });
  },
});

export default tenantsSlice.reducer;
