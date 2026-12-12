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

export const fetchTenantPortal = createAsyncThunk(
  'tenants/fetchPortal',
  async (_options, { rejectWithValue }) => {
    try {
      const [profile, rentsRes, billsRes, paymentsRes, complaintsRes, menusRes] = await Promise.all([
        tenantsService.getMyTenantProfile(),
        tenantsService.getMyRents({ limit: 100 }),
        tenantsService.getMyElectricBills({ limit: 100 }),
        tenantsService.getMyPayments({ limit: 100 }),
        tenantsService.getMyComplaints({ limit: 100 }),
        tenantsService.getMyFoodMenus({ limit: 100 }),
      ]);

      return {
        profile,
        rents: rentsRes?.rents || [],
        bills: billsRes?.bills || [],
        payments: paymentsRes?.payments || [],
        complaints: complaintsRes?.complaints || [],
        menus: menusRes?.menus || [],
        loadedAt: Date.now(),
      };
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to load your tenant dashboard'));
    }
  },
  {
    condition: ({ force = false } = {}, { getState }) => {
      if (force) return true;
      const { portalLoadedAt, portalLoading } = getState().tenants;
      return !portalLoading && (!portalLoadedAt || Date.now() - portalLoadedAt > 60_000);
    },
  },
);

export const createTenantComplaint = createAsyncThunk(
  'tenants/createPortalComplaint',
  async (payload, { rejectWithValue }) => {
    try {
      return await tenantsService.createComplaint(payload);
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to submit your complaint'));
    }
  },
);

export const createTenantPaymentOrder = createAsyncThunk(
  'tenants/createPaymentOrder',
  async (payload, { rejectWithValue }) => {
    try {
      return await tenantsService.createPaymentOrder(payload);
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to start your payment'));
    }
  },
);

export const verifyTenantPayment = createAsyncThunk(
  'tenants/verifyPayment',
  async (payload, { rejectWithValue }) => {
    try {
      return await tenantsService.verifyPayment(payload);
    } catch (error) {
      return rejectWithValue(getErr(error, 'Payment verification failed'));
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
