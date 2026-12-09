import { createSlice } from "@reduxjs/toolkit";
import {
  createOwner,
  fetchOrganizations,
  fetchProperties,
  updateOrganizationStatus,
  updatePropertyStatus,
} from "./superadminThunks.js";

const initialState = {
  organizations: [],
  organizationPagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
  organizationsStatus: "idle",
  organizationsError: null,
  properties: [],
  propertyPagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
  propertiesStatus: "idle",
  propertiesError: null,
  createOwnerStatus: "idle",
  createOwnerError: null,
  statusUpdateId: null,
  statusUpdateError: null,
};

const superadminSlice = createSlice({
  name: "superadmin",
  initialState,
  reducers: {
    clearCreateOwnerError(state) {
      state.createOwnerError = null;
    },
    clearStatusUpdateError(state) {
      state.statusUpdateError = null;
    },
  },
  extraReducers(builder) {
    builder
      .addCase(fetchOrganizations.pending, (state) => {
        state.organizationsStatus = "loading";
        state.organizationsError = null;
      })
      .addCase(fetchOrganizations.fulfilled, (state, action) => {
        state.organizationsStatus = "succeeded";
        state.organizations = action.payload.organizations;
        state.organizationPagination = action.payload.pagination;
      })
      .addCase(fetchOrganizations.rejected, (state, action) => {
        state.organizationsStatus = "failed";
        state.organizationsError = action.payload || action.error.message;
      })
      .addCase(fetchProperties.pending, (state) => {
        state.propertiesStatus = "loading";
        state.propertiesError = null;
      })
      .addCase(fetchProperties.fulfilled, (state, action) => {
        state.propertiesStatus = "succeeded";
        state.properties = action.payload.properties;
        state.propertyPagination = action.payload.pagination;
      })
      .addCase(fetchProperties.rejected, (state, action) => {
        state.propertiesStatus = "failed";
        state.propertiesError = action.payload || action.error.message;
      })
      .addCase(createOwner.pending, (state) => {
        state.createOwnerStatus = "loading";
        state.createOwnerError = null;
      })
      .addCase(createOwner.fulfilled, (state) => {
        state.createOwnerStatus = "succeeded";
      })
      .addCase(createOwner.rejected, (state, action) => {
        state.createOwnerStatus = "failed";
        state.createOwnerError = action.payload || action.error.message;
      })
      .addCase(updateOrganizationStatus.pending, (state, action) => {
        state.statusUpdateId = action.meta.arg.id;
        state.statusUpdateError = null;
      })
      .addCase(updateOrganizationStatus.fulfilled, (state, action) => {
        state.statusUpdateId = null;
        state.organizations = state.organizations.map((organization) =>
          organization._id === action.payload._id
            ? { ...organization, status: action.payload.status }
            : organization,
        );
      })
      .addCase(updateOrganizationStatus.rejected, (state, action) => {
        state.statusUpdateId = null;
        state.statusUpdateError = action.payload || action.error.message;
      })
      .addCase(updatePropertyStatus.pending, (state, action) => {
        state.statusUpdateId = action.meta.arg.id;
        state.statusUpdateError = null;
      })
      .addCase(updatePropertyStatus.fulfilled, (state, action) => {
        state.statusUpdateId = null;
        state.properties = state.properties.map((property) =>
          property._id === action.payload._id
            ? { ...property, status: action.payload.status }
            : property,
        );
      })
      .addCase(updatePropertyStatus.rejected, (state, action) => {
        state.statusUpdateId = null;
        state.statusUpdateError = action.payload || action.error.message;
      });
  },
});

export const { clearCreateOwnerError, clearStatusUpdateError } = superadminSlice.actions;
export default superadminSlice.reducer;
