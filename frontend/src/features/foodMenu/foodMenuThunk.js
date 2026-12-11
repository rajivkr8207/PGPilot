import { createAsyncThunk } from '@reduxjs/toolkit';
import { foodMenuService } from './services/foodMenuService.js';

const getErr = (error, fallback) => error?.response?.data?.message || error?.message || fallback;

export const fetchFoodMenus = createAsyncThunk(
  'foodMenu/fetchAll',
  async (params = {}, { rejectWithValue }) => {
    try {
      const [menusRes, pgsRes] = await Promise.all([
        foodMenuService.getMenus(params),
        foodMenuService.getPgs({ limit: 100 }),
      ]);
      return {
        menus: menusRes?.menus || [],
        pgs: pgsRes?.pgs || [],
      };
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to load food menus'));
    }
  },
);

export const saveFoodMenu = createAsyncThunk(
  'foodMenu/save',
  async ({ menuId, payload }, { rejectWithValue }) => {
    try {
      if (menuId) {
        return await foodMenuService.updateMenu(menuId, payload);
      }
      return await foodMenuService.createMenu(payload);
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to save food menu'));
    }
  },
);

export const removeFoodMenu = createAsyncThunk(
  'foodMenu/remove',
  async (menuId, { rejectWithValue }) => {
    try {
      return await foodMenuService.deleteMenu(menuId);
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to delete food menu'));
    }
  },
);
