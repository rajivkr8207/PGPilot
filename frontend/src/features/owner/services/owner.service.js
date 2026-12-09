import { api } from "../../../lib/api.js";

const getPayload = (response) => {
  const payload = response?.data?.data;
  if (!payload || typeof payload !== "object") {
    throw new Error("The server returned an invalid dashboard response.");
  }
  return payload;
};

const getPage = (response, key) => {
  const payload = getPayload(response);
  if (!Array.isArray(payload[key]) || !Number.isFinite(payload.pagination?.total)) {
    throw new Error("The server returned incomplete dashboard data.");
  }
  return payload;
};

export const ownerService = {
  async getDashboard() {
    const now = new Date();
    const [organizationResponse, propertiesResponse, bedsResponse, occupiedBedsResponse, tenantsResponse, rentsResponse] =
      await Promise.all([
        api.get("/organizations/me"),
        api.get("/properties/my", { params: { page: 1, limit: 6 } }),
        api.get("/beds", { params: { page: 1, limit: 1 } }),
        api.get("/beds", { params: { page: 1, limit: 1, status: "occupied" } }),
        api.get("/tenants", { params: { page: 1, limit: 5, status: "active" } }),
        api.get("/rents", {
          params: {
            page: 1,
            limit: 5,
            billingMonth: now.getMonth() + 1,
            billingYear: now.getFullYear(),
          },
        }),
      ]);

    const organization = getPayload(organizationResponse);
    if (Array.isArray(organization) || typeof organization.name !== "string") {
      throw new Error("Your organization details are unavailable.");
    }

    const properties = getPage(propertiesResponse, "properties");
    const beds = getPage(bedsResponse, "beds");
    const occupiedBeds = getPage(occupiedBedsResponse, "beds");
    const tenants = getPage(tenantsResponse, "tenants");
    const rents = getPage(rentsResponse, "rents");

    return {
      organization,
      properties: properties.properties,
      propertyCount: properties.pagination.total,
      bedCount: beds.pagination.total,
      occupiedBedCount: occupiedBeds.pagination.total,
      tenants: tenants.tenants,
      activeTenantCount: tenants.pagination.total,
      rents: rents.rents,
      currentMonthRentCount: rents.pagination.total,
      billingMonth: now.getMonth() + 1,
      billingYear: now.getFullYear(),
    };
  },
};
