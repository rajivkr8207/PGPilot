import { createSlice } from '@reduxjs/toolkit';
import { loginUser, logoutUser } from '../auth/authThunk.js';
import {
  checkInTenant,
  createTenantComplaint,
  createTenantPaymentOrder,
  fetchTenantPortal,
  fetchTenantsList,
  transferTenant,
  updateTenantStatus,
  verifyTenantPayment,
} from './tenantsThunk.js';

const initialState = {
  tenants: [],
  pgs: [],
  rooms: [],
  pagination: { total: 0, page: 1, limit: 10, totalPages: 0 },
  loading: false,
  actionLoading: false,
  error: null,
  myProfile: null,
  rents: [],
  bills: [],
  payments: [],
  portalComplaints: [],
  menus: [],
  portalLoading: false,
  portalActionLoading: false,
  portalError: null,
  portalLoadedAt: null,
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

      .addCase(fetchTenantPortal.pending, (state) => {
        state.portalLoading = true;
        state.portalError = null;
      })
      .addCase(fetchTenantPortal.fulfilled, (state, action) => {
        state.portalLoading = false;
        state.myProfile = action.payload.profile;
        state.rents = action.payload.rents;
        state.bills = action.payload.bills;
        state.payments = action.payload.payments;
        state.portalComplaints = action.payload.complaints;
        state.menus = action.payload.menus;
        state.portalLoadedAt = action.payload.loadedAt;
      })
      .addCase(fetchTenantPortal.rejected, (state, action) => {
        state.portalLoading = false;
        state.portalError = action.payload || action.error.message;
      })

      .addCase(createTenantComplaint.pending, (state) => {
        state.portalActionLoading = true;
        state.portalError = null;
      })
      .addCase(createTenantComplaint.fulfilled, (state, action) => {
        state.portalActionLoading = false;
        if (action.payload?._id) {
          state.portalComplaints = [action.payload, ...state.portalComplaints];
        }
      })
      .addCase(createTenantComplaint.rejected, (state, action) => {
        state.portalActionLoading = false;
        state.portalError = action.payload;
      })

      .addCase(createTenantPaymentOrder.pending, (state) => {
        state.portalActionLoading = true;
        state.portalError = null;
      })
      .addCase(createTenantPaymentOrder.fulfilled, (state) => {
        state.portalActionLoading = false;
      })
      .addCase(createTenantPaymentOrder.rejected, (state, action) => {
        state.portalActionLoading = false;
        state.portalError = action.payload;
      })
      .addCase(verifyTenantPayment.pending, (state) => {
        state.portalActionLoading = true;
        state.portalError = null;
      })
      .addCase(verifyTenantPayment.fulfilled, (state) => {
        state.portalActionLoading = false;
      })
      .addCase(verifyTenantPayment.rejected, (state, action) => {
        state.portalActionLoading = false;
        state.portalError = action.payload;
      })

      .addCase(loginUser.fulfilled, () => initialState)
      .addCase(logoutUser.fulfilled, () => initialState)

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
