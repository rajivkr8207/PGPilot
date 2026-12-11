import { createSlice } from '@reduxjs/toolkit';
import { createBed, createRoom, fetchRoomsBoard, updateBed, updateRoomStatus } from './roomsThunk.js';

const initialState = {
  rooms: [],
  pgs: [],
  pagination: { total: 0, page: 1, limit: 20, totalPages: 0 },
  loading: false,
  actionLoading: false,
  error: null,
};

const roomsSlice = createSlice({
  name: 'rooms',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchRoomsBoard.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRoomsBoard.fulfilled, (state, action) => {
        state.loading = false;
        state.rooms = action.payload.rooms;
        state.pgs = action.payload.pgs;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchRoomsBoard.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(createRoom.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(createRoom.fulfilled, (state, action) => {
        state.actionLoading = false;
        if (action.payload) state.rooms = [action.payload, ...state.rooms];
      })
      .addCase(createRoom.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      })

      .addCase(updateRoomStatus.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(updateRoomStatus.fulfilled, (state, action) => {
        state.actionLoading = false;
        const updated = action.payload;
        if (updated?._id) {
          state.rooms = state.rooms.map((r) => (r._id === updated._id ? updated : r));
        }
      })
      .addCase(updateRoomStatus.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      })

      .addCase(createBed.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(createBed.fulfilled, (state) => {
        state.actionLoading = false;
      })
      .addCase(createBed.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      })

      .addCase(updateBed.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(updateBed.fulfilled, (state) => {
        state.actionLoading = false;
      })
      .addCase(updateBed.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      });
  },
});

export default roomsSlice.reducer;
