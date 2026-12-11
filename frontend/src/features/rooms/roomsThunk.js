import { createAsyncThunk } from '@reduxjs/toolkit';
import { roomsService } from './services/roomsService.js';

const getErr = (error, fallback) => error?.response?.data?.message || error?.message || fallback;

export const fetchRoomsBoard = createAsyncThunk(
  'rooms/fetchBoard',
  async (params = {}, { rejectWithValue }) => {
    try {
      const [roomsRes, pgsRes] = await Promise.all([
        roomsService.getRooms(params),
        roomsService.getPgs({ limit: 100 }),
      ]);
      return {
        rooms: roomsRes?.rooms || [],
        pagination: roomsRes?.pagination || { total: 0, page: 1, limit: 20, totalPages: 0 },
        pgs: pgsRes?.pgs || [],
      };
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to load rooms'));
    }
  },
);

export const createRoom = createAsyncThunk(
  'rooms/createRoom',
  async (payload, { rejectWithValue }) => {
    try {
      return await roomsService.createRoom(payload);
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to create room'));
    }
  },
);

export const updateRoomStatus = createAsyncThunk(
  'rooms/updateRoomStatus',
  async ({ roomId, status }, { rejectWithValue }) => {
    try {
      return await roomsService.updateRoomStatus(roomId, status);
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to update room status'));
    }
  },
);

export const createBed = createAsyncThunk(
  'rooms/createBed',
  async (payload, { rejectWithValue }) => {
    try {
      return await roomsService.createBed(payload);
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to add bed'));
    }
  },
);

export const updateBed = createAsyncThunk(
  'rooms/updateBed',
  async ({ bedId, payload }, { rejectWithValue }) => {
    try {
      return await roomsService.updateBed(bedId, payload);
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to update bed'));
    }
  },
);
