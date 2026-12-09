import { api } from "../../../lib/api.js";
import { RESOURCE_META } from "../managementConfig.js";

const pageLimit = 10;

const readPage = (response, key) => {
  const data = response?.data?.data;
  if (!Array.isArray(data?.[key]) || !data.pagination) {
    throw new Error("The server returned an invalid management response.");
  }
  return { records: data[key], pagination: data.pagination };
};

const fetchList = async (endpoint, key, params = {}) => {
  const response = await api.get(endpoint, {
    params: { page: 1, limit: 100, ...params },
  });
  return readPage(response, key).records;
};

const fetchAllPages = async (endpoint, key, params = {}) => {
  const records = [];
  let page = 1;
  let totalPages = 1;
  while (page <= totalPages) {
    const response = await api.get(endpoint, {
      params: { page, limit: 100, ...params },
    });
    const result = readPage(response, key);
    records.push(...result.records);
    totalPages = result.pagination.totalPages;
    page += 1;
  }
  return records;
};

const referenceRequirements = {
  managers: ["properties"],
  rooms: ["properties"],
  beds: ["properties", "rooms"],
  tenants: ["properties", "rooms", "beds"],
  rents: ["properties", "rooms", "tenants"],
  deposits: ["properties", "tenants"],
  "meter-readings": ["properties", "rooms"],
  "electric-bills": ["meterReadings", "tenants"],
  payments: ["properties", "tenants", "rents", "electricBills"],
  "food-menus": ["properties"],
};

const getReference = async (key, role) => {
  if (key === "properties" && role === "pgmanager") {
    const assignments = await fetchAllPages("/manager-assignments", "assignments", { status: "active" });
    const uniqueProperties = new Map();
    assignments.forEach((assignment) => {
      const property = assignment.propertyId;
      if (property?._id) uniqueProperties.set(property._id, property);
    });
    return [...uniqueProperties.values()];
  }

  const references = {
    properties: ["/properties/my", "properties", { status: "active" }],
    rooms: ["/rooms", "rooms", { status: "active" }],
    beds: ["/beds", "beds", { status: "available" }],
    tenants: ["/tenants", "tenants"],
    meterReadings: ["/meter-readings", "readings"],
    rents: ["/rents", "rents"],
    electricBills: ["/electric-bills", "bills"],
  };
  const reference = references[key];
  if (!reference) throw new Error(`Unknown form reference: ${key}`);
  const [endpoint, listKey, params] = reference;
  const fetcher = ["properties", "rooms", "beds", "tenants"].includes(key)
    ? fetchAllPages
    : fetchList;
  return fetcher(endpoint, listKey, params);
};

const resolveResource = (resource) => {
  const meta = RESOURCE_META[resource];
  if (!meta) throw new Error("This management section is not available.");
  return meta;
};

export const managementService = {
  async getOperationsData(role) {
    const propertiesPromise = role === "pgmanager"
      ? fetchAllPages("/manager-assignments", "assignments", { status: "active" }).then((assignments) => {
          const uniqueProperties = new Map();
          assignments.forEach((assignment) => {
            const property = assignment.propertyId;
            if (property?._id) uniqueProperties.set(property._id, property);
          });
          return [...uniqueProperties.values()];
        })
      : fetchAllPages("/properties/my", "properties");

    const [properties, rooms, beds, tenants] = await Promise.all([
      propertiesPromise,
      fetchAllPages("/rooms", "rooms"),
      fetchAllPages("/beds", "beds"),
      fetchAllPages("/tenants", "tenants"),
    ]);
    return { properties, rooms, beds, tenants };
  },

  async getResource(resource, page = 1) {
    const meta = resolveResource(resource);
    const response = await api.get(meta.endpoint, {
      params: { page, limit: pageLimit },
    });
    const result = readPage(response, meta.listKey);
    return { resource, ...result };
  },

  async getFormOptions(resource, role) {
    const keys = referenceRequirements[resource] || [];
    const entries = await Promise.all(
      keys.map(async (key) => [key, await getReference(key, role)]),
    );
    return Object.fromEntries(entries);
  },

  async createResource(resource, payload) {
    const meta = resolveResource(resource);
    const endpoint = resource === "managers" ? "/users/managers" : meta.writeEndpoint || meta.endpoint;
    const response = await api.post(endpoint, payload);
    return response.data.data;
  },

  async updateResource(resource, id, payload) {
    const meta = resolveResource(resource);
    const baseEndpoint = meta.writeEndpoint || meta.endpoint;
    let endpoint = `${baseEndpoint}/${id}`;
    if (resource === "managers") endpoint = `/manager-assignments/${id}`;
    if (resource === "properties" && payload.status !== undefined) {
      endpoint = `/properties/${id}/status`;
    }
    if (resource === "rooms" && payload.status !== undefined) {
      endpoint = `/rooms/${id}/status`;
    }
    if (resource === "payments" && payload.status !== undefined) {
      endpoint = `/payments/${id}/status`;
    }
    const response = await api.patch(endpoint, payload);
    return response.data.data;
  },

  async deleteResource(resource, id) {
    const meta = resolveResource(resource);
    const response = await api.delete(`${meta.writeEndpoint || meta.endpoint}/${id}`);
    return response.data.data;
  },

  async performAction(resource, id, action, payload = {}) {
    if (resource === "tenants" && action === "transfer") {
      const response = await api.post(`/tenants/${id}/transfer`, payload);
      return response.data.data;
    }
    if (resource === "electric-bills" && action === "cancel") {
      const response = await api.patch(`/electric-bills/${id}/cancel`);
      return response.data.data;
    }
    if (resource === "deposits" && action === "settle") {
      const response = await api.post(`/deposits/${id}/settle`, payload);
      return response.data.data;
    }
    if (resource === "deposits" && action === "payment") {
      const response = await api.post(`/deposits/${id}/payments`, payload);
      return response.data.data;
    }
    if (resource === "rents" && action === "payment") {
      const response = await api.patch(`/rents/${id}/pay`, payload);
      return response.data.data;
    }
    throw new Error("This action is not available for the selected record.");
  },
};
