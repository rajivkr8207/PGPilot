import { createAsyncThunk } from "@reduxjs/toolkit";
import { managementService } from "./services/management.service.js";

function getErrorMessage(error) {
  return error.response?.data?.message || error.message || "Unable to complete this request.";
}

export const fetchResource = createAsyncThunk(
  "management/fetchResource",
  async ({ resource, page = 1 }, { rejectWithValue }) => {
    try {
      return await managementService.getResource(resource, page);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const fetchOperationsData = createAsyncThunk(
  "management/fetchOperationsData",
  async ({ role }, { rejectWithValue }) => {
    try {
      return await managementService.getOperationsData(role);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const fetchFormOptions = createAsyncThunk(
  "management/fetchFormOptions",
  async ({ resource, role }, { rejectWithValue }) => {
    try {
      return { resource, options: await managementService.getFormOptions(resource, role) };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const createResource = createAsyncThunk(
  "management/createResource",
  async ({ resource, payload }, { rejectWithValue }) => {
    try {
      return await managementService.createResource(resource, payload);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const updateResource = createAsyncThunk(
  "management/updateResource",
  async ({ resource, id, payload }, { rejectWithValue }) => {
    try {
      return await managementService.updateResource(resource, id, payload);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const deleteResource = createAsyncThunk(
  "management/deleteResource",
  async ({ resource, id }, { rejectWithValue }) => {
    try {
      await managementService.deleteResource(resource, id);
      return { id };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const performResourceAction = createAsyncThunk(
  "management/performResourceAction",
  async ({ resource, id, action, payload }, { rejectWithValue }) => {
    try {
      await managementService.performAction(resource, id, action, payload);
      return { id };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);
