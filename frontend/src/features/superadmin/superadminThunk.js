import { createAsyncThunk } from '@reduxjs/toolkit';
import { ROLES } from '../../constants/roles.js';
import { superadminService } from './services/superadminService.js';

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

export const fetchAdminOverview = createAsyncThunk(
  'superadmin/fetchAdminOverview',
  async (_, { rejectWithValue }) => {
    try {
      const [ownersRes, managersRes, tenantsRes, pgsRes, roomsRes] = await Promise.all([
        superadminService.getUsers({ role: ROLES.PG_OWNER, limit: 5 }),
        superadminService.getUsers({ role: ROLES.PG_MANAGER, limit: 5 }),
        superadminService.getTenants({ limit: 5 }),
        superadminService.getPgs({ limit: 6 }),
        superadminService.getRooms({ limit: 100 }),
      ]);

      return {
        stats: {
          totalOwners: ownersRes?.pagination?.total || 0,
          totalManagers: managersRes?.pagination?.total || 0,
          totalTenants: tenantsRes?.pagination?.total || 0,
          totalPgs: pgsRes?.pagination?.total || 0,
          totalRooms: roomsRes?.pagination?.total || 0,
        },
        recentOwners: ownersRes?.users || [],
        recentPgs: pgsRes?.pgs || [],
        recentTenants: tenantsRes?.tenants || [],
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to load admin overview'));
    }
  },
);

export const fetchOwners = createAsyncThunk(
  'superadmin/fetchOwners',
  async (params = {}, { rejectWithValue }) => {
    try {
      return await superadminService.getUsers({ role: ROLES.PG_OWNER, ...params });
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to load PG owners'));
    }
  },
);

export const createOwnerAccount = createAsyncThunk(
  'superadmin/createOwnerAccount',
  async (ownerPayload, { rejectWithValue }) => {
    try {
      return await superadminService.createOwner(ownerPayload);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to create PG owner'));
    }
  },
);

export const toggleAccountStatus = createAsyncThunk(
  'superadmin/toggleAccountStatus',
  async ({ userId, payload }, { rejectWithValue }) => {
    try {
      return await superadminService.updateUserAccount(userId, payload);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to update account status'));
    }
  },
);

export const fetchOwnerPgs = createAsyncThunk(
  'superadmin/fetchOwnerPgs',
  async (ownerId, { rejectWithValue }) => {
    try {
      const data = await superadminService.getPgs({ ownerId, limit: 50 });
      return data?.pgs || [];
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to load owner PG details'));
    }
  },
);

export const fetchManagers = createAsyncThunk(
  'superadmin/fetchManagers',
  async (params = {}, { rejectWithValue }) => {
    try {
      const [usersData, assignmentsData] = await Promise.all([
        superadminService.getUsers({ role: ROLES.PG_MANAGER, ...params }),
        superadminService.getManagerAssignments({ limit: 100 }),
      ]);
      return {
        users: usersData?.users || [],
        pagination: usersData?.pagination || { total: 0, page: 1, limit: 10, totalPages: 0 },
        assignments: assignmentsData?.assignments || [],
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to load PG managers'));
    }
  },
);

export const fetchTenants = createAsyncThunk(
  'superadmin/fetchTenants',
  async (params = {}, { rejectWithValue }) => {
    try {
      const [tenantsData, pgsData] = await Promise.all([
        superadminService.getTenants(params),
        superadminService.getPgs({ limit: 100 }),
      ]);
      return {
        tenants: tenantsData?.tenants || [],
        pagination: tenantsData?.pagination || { total: 0, page: 1, limit: 10, totalPages: 0 },
        pgs: pgsData?.pgs || [],
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to load tenants'));
    }
  },
);
