import { createSlice } from '@reduxjs/toolkit';
import { fetchFoodMenus, removeFoodMenu, saveFoodMenu } from './foodMenuThunk.js';

const initialState = {
  menus: [],
  pgs: [],
  loading: false,
  actionLoading: false,
  error: null,
};

const foodMenuSlice = createSlice({
  name: 'foodMenu',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchFoodMenus.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchFoodMenus.fulfilled, (state, action) => {
        state.loading = false;
        state.menus = action.payload.menus;
        state.pgs = action.payload.pgs;
      })
      .addCase(fetchFoodMenus.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(saveFoodMenu.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(saveFoodMenu.fulfilled, (state, action) => {
        state.actionLoading = false;
        const saved = action.payload;
        if (!saved?._id) return;
        const exists = state.menus.some((m) => m._id === saved._id);
        state.menus = exists
          ? state.menus.map((m) => (m._id === saved._id ? saved : m))
          : [...state.menus, saved];
      })
      .addCase(saveFoodMenu.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      })

      .addCase(removeFoodMenu.fulfilled, (state, action) => {
        state.menus = state.menus.filter((m) => m._id !== action.payload);
      });
  },
});

export default foodMenuSlice.reducer;
