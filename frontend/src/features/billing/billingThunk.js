import { createAsyncThunk } from '@reduxjs/toolkit';
import { billingService } from './services/billingService.js';

const getErr = (error, fallback) => error?.response?.data?.message || error?.message || fallback;

export const fetchBillingData = createAsyncThunk(
  'billing/fetchAll',
  async (params = {}, { rejectWithValue }) => {
    try {
      const [rentsRes, billsRes, readingsRes, paymentsRes, tenantsRes, roomsRes] = await Promise.all([
        billingService.getRents({ limit: 50, ...params }),
        billingService.getElectricBills({ limit: 50, ...params }),
        billingService.getMeterReadings({ limit: 50, ...params }),
        billingService.getPayments({ limit: 50, ...params }),
        billingService.getTenants({ status: 'active', limit: 100 }),
        billingService.getRooms({ limit: 100 }),
      ]);
      return {
        rents: rentsRes?.rents || [],
        bills: billsRes?.bills || [],
        readings: readingsRes?.meterReadings || [],
        payments: paymentsRes?.payments || [],
        tenants: tenantsRes?.tenants || [],
        rooms: roomsRes?.rooms || [],
      };
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to load billing data'));
    }
  },
);

export const createRentRecord = createAsyncThunk(
  'billing/createRent',
  async (payload, { rejectWithValue }) => {
    try {
      return await billingService.createRent(payload);
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to create rent record'));
    }
  },
);

export const payRentRecord = createAsyncThunk(
  'billing/payRent',
  async ({ rentId, payload }, { rejectWithValue }) => {
    try {
      return await billingService.recordRentPayment(rentId, payload);
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to record rent payment'));
    }
  },
);

export const createMeterReadingRecord = createAsyncThunk(
  'billing/createMeterReading',
  async (payload, { rejectWithValue }) => {
    try {
      return await billingService.createMeterReading(payload);
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to record meter reading'));
    }
  },
);

export const createElectricBillRecord = createAsyncThunk(
  'billing/createElectricBill',
  async (payload, { rejectWithValue }) => {
    try {
      return await billingService.createElectricBill(payload);
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to generate electricity bill'));
    }
  },
);

export const recordManualPayment = createAsyncThunk(
  'billing/recordManualPayment',
  async (payload, { rejectWithValue }) => {
    try {
      return await billingService.createPayment(payload);
    } catch (error) {
      return rejectWithValue(getErr(error, 'Failed to record payment'));
    }
  },
);
