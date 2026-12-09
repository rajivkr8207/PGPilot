import { createSlice } from "@reduxjs/toolkit";
import {
  createResource,
  deleteResource,
  fetchFormOptions,
  fetchOperationsData,
  fetchResource,
  performResourceAction,
  updateResource,
} from "./managementThunks.js";

const initialState = {
  resource: null,
  records: [],
  pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
  status: "idle",
  error: null,
  options: {},
  optionsStatus: "idle",
  optionsError: null,
  operationsData: { properties: [], rooms: [], beds: [], tenants: [] },
  operationsStatus: "idle",
  operationsError: null,
  saving: false,
  mutationError: null,
};

const managementSlice = createSlice({
  name: "management",
  initialState,
  reducers: {
    clearMutationError(state) {
      state.mutationError = null;
    },
  },
  extraReducers(builder) {
    builder
      .addCase(fetchResource.pending, (state, action) => {
        if (state.resource !== action.meta.arg.resource) {
          state.records = [];
          state.pagination = { page: 1, limit: 10, total: 0, totalPages: 0 };
        }
        state.resource = action.meta.arg.resource;
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchResource.fulfilled, (state, action) => {
        state.resource = action.payload.resource;
        state.records = action.payload.records;
        state.pagination = action.payload.pagination;
        state.status = "succeeded";
      })
      .addCase(fetchResource.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || action.error.message;
      })
      .addCase(fetchOperationsData.pending, (state) => {
        state.operationsStatus = "loading";
        state.operationsError = null;
      })
      .addCase(fetchOperationsData.fulfilled, (state, action) => {
        state.operationsData = action.payload;
        state.operationsStatus = "succeeded";
      })
      .addCase(fetchOperationsData.rejected, (state, action) => {
        state.operationsStatus = "failed";
        state.operationsError = action.payload || action.error.message;
      })
      .addCase(fetchFormOptions.pending, (state) => {
        state.optionsStatus = "loading";
        state.optionsError = null;
      })
      .addCase(fetchFormOptions.fulfilled, (state, action) => {
        state.options = { ...state.options, [action.payload.resource]: action.payload.options };
        state.optionsStatus = "succeeded";
      })
      .addCase(fetchFormOptions.rejected, (state, action) => {
        state.optionsStatus = "failed";
        state.optionsError = action.payload || action.error.message;
      })
      .addMatcher(
        (action) =>
          [createResource.pending.type, updateResource.pending.type, deleteResource.pending.type, performResourceAction.pending.type].includes(action.type),
        (state) => {
          state.saving = true;
          state.mutationError = null;
        },
      )
      .addMatcher(
        (action) =>
          [createResource.fulfilled.type, updateResource.fulfilled.type, deleteResource.fulfilled.type, performResourceAction.fulfilled.type].includes(action.type),
        (state) => {
          state.saving = false;
        },
      )
      .addMatcher(
        (action) =>
          [createResource.rejected.type, updateResource.rejected.type, deleteResource.rejected.type, performResourceAction.rejected.type].includes(action.type),
        (state, action) => {
          state.saving = false;
          state.mutationError = action.payload || action.error.message;
        },
      );
  },
});

export const { clearMutationError } = managementSlice.actions;
export default managementSlice.reducer;
