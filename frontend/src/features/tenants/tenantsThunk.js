import { createAsyncThunk } from '@reduxjs/toolkit';
import { tenantsService } from './services/tenantsService.js';

const getErr = (error, fallback) => error?.response?.data?.message || error?.message || fallback;

export const fetchTenantsList = createAsyncThunk(
  'tenants/fetchList',
  async (params = {}, { rejectWithValue }) => {
    try {
      const [tenantsRes, pgsRes, roomsRes] = await Promise.all([
        tenantsService.getTenants(params),
        tenantsService.getPgs({ limit: 100 }),
        tenantsService.getRooms({ limit: 100 }),
      ]);
      return {
        tenants: tenantsRes?.tenants || [],
        pagination: tenantsRes?.pagination || { total: 0, page: 1, limit: 10, totalPages: 0 },
        pgs: pgsRes?.pgs || [],
        rooms: roomsRes?.rooms || [],
      };
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to load tenants'));
    }
  },
);

export const checkInTenant = createAsyncThunk(
  'tenants/checkIn',
  async (payload, { rejectWithValue }) => {
    try {
      return await tenantsService.createTenant(payload);
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to check in tenant'));
    }
  },
);

export const updateTenantStatus = createAsyncThunk(
  'tenants/updateStatus',
  async ({ tenantId, payload }, { rejectWithValue }) => {
    try {
      return await tenantsService.updateTenant(tenantId, payload);
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to update tenant'));
    }
  },
);

export const transferTenant = createAsyncThunk(
  'tenants/transfer',
  async ({ tenantId, payload }, { rejectWithValue }) => {
    try {
      return await tenantsService.transferTenant(tenantId, payload);
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to transfer tenant'));
    }
  },
);
