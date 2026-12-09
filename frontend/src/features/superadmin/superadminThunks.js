import { createAsyncThunk } from "@reduxjs/toolkit";
import { superadminService } from "./services/superadmin.service.js";

function getErrorMessage(error) {
  return error.response?.data?.message || error.message || "Something went wrong.";
}

export const fetchOrganizations = createAsyncThunk(
  "superadmin/fetchOrganizations",
  async (page, { rejectWithValue }) => {
    try {
      return await superadminService.getOrganizations(page);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const fetchProperties = createAsyncThunk(
  "superadmin/fetchProperties",
  async (page, { rejectWithValue }) => {
    try {
      return await superadminService.getProperties(page);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const createOwner = createAsyncThunk(
  "superadmin/createOwner",
  async (payload, { rejectWithValue }) => {
    try {
      return await superadminService.createOwner(payload);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const updateOrganizationStatus = createAsyncThunk(
  "superadmin/updateOrganizationStatus",
  async ({ id, status }, { rejectWithValue }) => {
    try {
      return await superadminService.updateOrganizationStatus(id, status);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const updatePropertyStatus = createAsyncThunk(
  "superadmin/updatePropertyStatus",
  async ({ id, status }, { rejectWithValue }) => {
    try {
      return await superadminService.updatePropertyStatus(id, status);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);
