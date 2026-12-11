import { createSlice } from '@reduxjs/toolkit';
import {
  createOwnerAccount,
  fetchAdminOverview,
  fetchManagers,
  fetchOwnerPgs,
  fetchOwners,
  fetchTenants,
  toggleAccountStatus,
} from './superadminThunk.js';

const defaultPagination = { total: 0, page: 1, limit: 10, totalPages: 0 };

const initialState = {
  overview: {
    stats: {
      totalOwners: 0,
      totalManagers: 0,
      totalTenants: 0,
      totalPgs: 0,
      totalRooms: 0,
    },
    recentOwners: [],
    recentPgs: [],
    recentTenants: [],
  },
  owners: [],
  ownersPagination: defaultPagination,
  ownerPgs: [],
  managers: [],
  managersPagination: defaultPagination,
  managerAssignments: [],
  tenants: [],
  tenantsPagination: defaultPagination,
  allPgs: [],
  loading: false,
  actionLoading: false,
  ownerPgsLoading: false,
  error: null,
};

const superadminSlice = createSlice({
  name: 'superadmin',
  initialState,
  reducers: {
    clearSuperadminError(state) {
      state.error = null;
    },
    clearOwnerPgs(state) {
      state.ownerPgs = [];
    },
  },
  extraReducers: (builder) => {
    builder
      // Overview
      .addCase(fetchAdminOverview.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAdminOverview.fulfilled, (state, action) => {
        state.loading = false;
        state.overview = action.payload;
      })
      .addCase(fetchAdminOverview.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Owners
      .addCase(fetchOwners.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOwners.fulfilled, (state, action) => {
        state.loading = false;
        state.owners = action.payload?.users || [];
        state.ownersPagination = action.payload?.pagination || defaultPagination;
      })
      .addCase(fetchOwners.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Create Owner
      .addCase(createOwnerAccount.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(createOwnerAccount.fulfilled, (state, action) => {
        state.actionLoading = false;
        if (action.payload) {
          state.owners = [action.payload, ...state.owners];
          state.ownersPagination.total += 1;
        }
      })
      .addCase(createOwnerAccount.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      })

      // Toggle Account Status
      .addCase(toggleAccountStatus.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(toggleAccountStatus.fulfilled, (state, action) => {
        state.actionLoading = false;
        const updated = action.payload;
        if (!updated?._id) return;
        state.owners = state.owners.map((item) => (item._id === updated._id ? updated : item));
        state.managers = state.managers.map((item) => (item._id === updated._id ? updated : item));
      })
      .addCase(toggleAccountStatus.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      })

      // Owner PGs
      .addCase(fetchOwnerPgs.pending, (state) => {
        state.ownerPgsLoading = true;
      })
      .addCase(fetchOwnerPgs.fulfilled, (state, action) => {
        state.ownerPgsLoading = false;
        state.ownerPgs = action.payload;
      })
      .addCase(fetchOwnerPgs.rejected, (state, action) => {
        state.ownerPgsLoading = false;
        state.error = action.payload;
      })

      // Managers
      .addCase(fetchManagers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchManagers.fulfilled, (state, action) => {
        state.loading = false;
        state.managers = action.payload.users;
        state.managersPagination = action.payload.pagination;
        state.managerAssignments = action.payload.assignments;
      })
      .addCase(fetchManagers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Tenants
      .addCase(fetchTenants.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTenants.fulfilled, (state, action) => {
        state.loading = false;
        state.tenants = action.payload.tenants;
        state.tenantsPagination = action.payload.pagination;
        state.allPgs = action.payload.pgs;
      })
      .addCase(fetchTenants.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearSuperadminError, clearOwnerPgs } = superadminSlice.actions;
export default superadminSlice.reducer;
