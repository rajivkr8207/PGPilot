import { createAsyncThunk } from '@reduxjs/toolkit';
import { ownerService } from './services/ownerService.js';

const getErr = (error, fallback) => error?.response?.data?.message || error?.message || fallback;

export const fetchOwnerOverview = createAsyncThunk(
  'owner/fetchOverview',
  async (_, { rejectWithValue }) => {
    try {
      const [pgsRes, roomsRes, tenantsRes, rentsRes, complaintsRes] = await Promise.all([
        ownerService.getPgs({ limit: 50 }),
        ownerService.getRooms({ limit: 100 }),
        ownerService.getTenants({ status: 'active', limit: 50 }),
        ownerService.getRents({ status: 'pending', limit: 50 }),
        ownerService.getComplaints({ status: 'open', limit: 50 }),
      ]);
      const rooms = roomsRes?.rooms || [];
      const totalCapacity = rooms.reduce((sum, r) => sum + (r.totalCapacity || 0), 0);
      const availableSlots = rooms.reduce((sum, r) => sum + (r.availableSlots || 0), 0);
      return {
        pgs: pgsRes?.pgs || [],
        stats: {
          totalPgs: pgsRes?.pagination?.total || 0,
          totalRooms: roomsRes?.pagination?.total || 0,
          totalCapacity,
          availableSlots,
          activeTenants: tenantsRes?.pagination?.total || 0,
          pendingRents: rentsRes?.pagination?.total || 0,
          openComplaints: complaintsRes?.pagination?.total || 0,
        },
        recentRooms: rooms.slice(0, 6),
        recentComplaints: (complaintsRes?.complaints || []).slice(0, 5),
      };
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to load dashboard overview'));
    }
  },
);

export const fetchMyPgs = createAsyncThunk(
  'owner/fetchMyPgs',
  async (params = {}, { rejectWithValue }) => {
    try {
      return await ownerService.getPgs(params);
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to load PGs'));
    }
  },
);

export const createPg = createAsyncThunk(
  'owner/createPg',
  async (payload, { rejectWithValue }) => {
    try {
      return await ownerService.createPg(payload);
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to create PG'));
    }
  },
);

export const updatePg = createAsyncThunk(
  'owner/updatePg',
  async ({ pgId, payload }, { rejectWithValue }) => {
    try {
      return await ownerService.updatePg(pgId, payload);
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to update PG'));
    }
  },
);

export const fetchOwnerManagers = createAsyncThunk(
  'owner/fetchManagers',
  async (params = {}, { rejectWithValue }) => {
    try {
      const [managersData, assignmentsData] = await Promise.all([
        ownerService.getManagers(params),
        ownerService.getManagerAssignments({ limit: 100 }),
      ]);
      return {
        managers: managersData?.users || [],
        pagination: managersData?.pagination || { total: 0, page: 1, limit: 10, totalPages: 0 },
        assignments: assignmentsData?.assignments || [],
      };
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to load managers'));
    }
  },
);

export const createAndAssignManager = createAsyncThunk(
  'owner/createAndAssignManager',
  async ({ manager, startDate, notes }, { rejectWithValue }) => {
    try {
      const createdManager = await ownerService.createManagerAccount(manager);
      const assignment = await ownerService.createManagerAssignment({
        managerId: createdManager._id,
        startDate: startDate || new Date().toISOString().split('T')[0],
        notes,
      });
      return { manager: createdManager, assignment };
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to create manager'));
    }
  },
);

export const assignExistingManager = createAsyncThunk(
  'owner/assignExistingManager',
  async (payload, { rejectWithValue }) => {
    try {
      return await ownerService.createManagerAssignment(payload);
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to assign manager'));
    }
  },
);

export const updateAssignmentStatus = createAsyncThunk(
  'owner/updateAssignmentStatus',
  async ({ assignmentId, payload }, { rejectWithValue }) => {
    try {
      return await ownerService.updateManagerAssignment(assignmentId, payload);
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to update assignment'));
    }
  },
);
