import { createSlice } from '@reduxjs/toolkit';
import {
  assignExistingManager,
  createAndAssignManager,
  createPg,
  fetchMyPgs,
  fetchOwnerManagers,
  fetchOwnerOverview,
  updateAssignmentStatus,
  updatePg,
} from './ownerThunk.js';

const defaultPagination = { total: 0, page: 1, limit: 10, totalPages: 0 };

const initialState = {
  overview: {
    pgs: [],
    stats: {
      totalPgs: 0,
      totalRooms: 0,
      totalCapacity: 0,
      availableSlots: 0,
      activeTenants: 0,
      pendingRents: 0,
      openComplaints: 0,
    },
    recentRooms: [],
    recentComplaints: [],
  },
  pgs: [],
  pgLimit: 1,
  pgsPagination: defaultPagination,
  managers: [],
  managersPagination: defaultPagination,
  assignments: [],
  loading: false,
  actionLoading: false,
  error: null,
};

const ownerSlice = createSlice({
  name: 'owner',
  initialState,
  reducers: {
    clearOwnerError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchOwnerOverview.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOwnerOverview.fulfilled, (state, action) => {
        state.loading = false;
        state.overview = action.payload;
      })
      .addCase(fetchOwnerOverview.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(fetchMyPgs.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMyPgs.fulfilled, (state, action) => {
        state.loading = false;
        state.pgs = action.payload?.pgs || [];
        state.pgLimit = action.payload?.pgLimit || 1;
        state.pgsPagination = action.payload?.pagination || defaultPagination;
      })
      .addCase(fetchMyPgs.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(createPg.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(createPg.fulfilled, (state, action) => {
        state.actionLoading = false;
        if (action.payload) {
          state.pgs = [action.payload, ...state.pgs];
          state.pgsPagination.total += 1;
        }
      })
      .addCase(createPg.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      })

      .addCase(updatePg.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(updatePg.fulfilled, (state, action) => {
        state.actionLoading = false;
        const updated = action.payload;
        if (updated?._id) {
          state.pgs = state.pgs.map((pg) => (pg._id === updated._id ? updated : pg));
        }
      })
      .addCase(updatePg.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      })

      .addCase(fetchOwnerManagers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOwnerManagers.fulfilled, (state, action) => {
        state.loading = false;
        state.managers = action.payload.managers;
        state.managersPagination = action.payload.pagination;
        state.assignments = action.payload.assignments;
      })
      .addCase(fetchOwnerManagers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(createAndAssignManager.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(createAndAssignManager.fulfilled, (state, action) => {
        state.actionLoading = false;
        if (action.payload?.manager) {
          state.managers = [action.payload.manager, ...state.managers];
        }
        if (action.payload?.assignment) {
          state.assignments = [action.payload.assignment, ...state.assignments];
        }
      })
      .addCase(createAndAssignManager.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      })

      .addCase(assignExistingManager.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(assignExistingManager.fulfilled, (state, action) => {
        state.actionLoading = false;
        if (action.payload) state.assignments = [action.payload, ...state.assignments];
      })
      .addCase(assignExistingManager.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      })

      .addCase(updateAssignmentStatus.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(updateAssignmentStatus.fulfilled, (state, action) => {
        state.actionLoading = false;
        const updated = action.payload;
        if (updated?._id) {
          state.assignments = state.assignments.map((a) => (a._id === updated._id ? updated : a));
        }
      })
      .addCase(updateAssignmentStatus.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      });
  },
});

export const { clearOwnerError } = ownerSlice.actions;
export default ownerSlice.reducer;
