import { api } from "../../../lib/api.js";

const getPayload = (response) => {
  const payload = response?.data?.data;
  if (!payload || typeof payload !== "object") {
    throw new Error("The server returned an invalid operations response.");
  }
  return payload;
};

const getPage = (response, key) => {
  const payload = getPayload(response);
  if (!Array.isArray(payload[key]) || !Number.isFinite(payload.pagination?.total)) {
    throw new Error("The server returned incomplete operations data.");
  }
  return payload;
};

export const managerService = {
  async getDashboard() {
    const [assignmentsResponse, tenantsResponse, complaintsResponse, readingsResponse] =
      await Promise.all([
        api.get("/manager-assignments", { params: { status: "active", page: 1, limit: 100 } }),
        api.get("/tenants", { params: { status: "active", page: 1, limit: 1 } }),
        api.get("/complaints", { params: { status: "open", page: 1, limit: 5 } }),
        api.get("/meter-readings", { params: { page: 1, limit: 5 } }),
      ]);

    const assignments = getPage(assignmentsResponse, "assignments");
    const tenants = getPage(tenantsResponse, "tenants");
    const complaints = getPage(complaintsResponse, "complaints");
    const readings = getPage(readingsResponse, "readings");
    const properties = new Map();
    assignments.assignments.forEach((assignment) => {
      const property = assignment.propertyId;
      if (property?._id) properties.set(property._id, property);
    });

    return {
      assignments: assignments.assignments,
      properties: [...properties.values()],
      activeTenantCount: tenants.pagination.total,
      complaints: complaints.complaints,
      openComplaintCount: complaints.pagination.total,
      readings: readings.readings,
    };
  },
};
