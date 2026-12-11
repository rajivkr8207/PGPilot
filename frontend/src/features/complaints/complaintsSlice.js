import { createSlice } from '@reduxjs/toolkit';
import { fetchComplaints, updateComplaint } from './complaintsThunk.js';

const initialState = {
  complaints: [],
  pagination: { total: 0, page: 1, limit: 10, totalPages: 0 },
  loading: false,
  actionLoading: false,
  error: null,
};

const complaintsSlice = createSlice({
  name: 'complaints',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchComplaints.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchComplaints.fulfilled, (state, action) => {
        state.loading = false;
        state.complaints = action.payload?.complaints || [];
        state.pagination = action.payload?.pagination || initialState.pagination;
      })
      .addCase(fetchComplaints.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(updateComplaint.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(updateComplaint.fulfilled, (state, action) => {
        state.actionLoading = false;
        const updated = action.payload;
        if (updated?._id) {
          state.complaints = state.complaints.map((c) => (c._id === updated._id ? updated : c));
        }
      })
      .addCase(updateComplaint.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      });
  },
});

export default complaintsSlice.reducer;
