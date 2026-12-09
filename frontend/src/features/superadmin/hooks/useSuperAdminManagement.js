import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  clearCreateOwnerError,
  clearStatusUpdateError,
} from "../superadminSlice.js";
import {
  createOwner,
  fetchOrganizations,
  fetchProperties,
  updateOrganizationStatus,
  updatePropertyStatus,
} from "../superadminThunks.js";

const TABS = ["Owners", "Organizations", "Properties"];

function useSuperAdminManagement() {
  const dispatch = useDispatch();
  const admin = useSelector((state) => state.superadmin);
  const [activeTab, setActiveTab] = useState(TABS[0]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    dispatch(fetchOrganizations(1));
    dispatch(fetchProperties(1));
  }, [dispatch]);

  const organizations = admin.organizations;
  const properties = admin.properties;
  const filteredOrganizations = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return organizations;
    return organizations.filter((organization) =>
      [
        organization.name,
        organization.ownerId?.name,
        organization.ownerId?.email,
        organization.ownerId?.phone,
        organization.city,
        organization.state,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term)),
    );
  }, [organizations, search]);
  const filteredProperties = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return properties;
    return properties.filter((property) =>
      [
        property.name,
        property.organizationId?.name,
        property.ownerId?.name,
        property.city,
        property.state,
        property.address,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term)),
    );
  }, [properties, search]);

  const loadPage = useCallback(
    (page) => {
      if (activeTab === "Properties") {
        dispatch(fetchProperties(page));
      } else {
        dispatch(fetchOrganizations(page));
      }
    },
    [activeTab, dispatch],
  );
  const setTab = useCallback((tab) => {
    setSearch("");
    setActiveTab(tab);
  }, []);
  const updateOrganization = useCallback(
    (id, status) => dispatch(updateOrganizationStatus({ id, status })),
    [dispatch],
  );
  const updateProperty = useCallback(
    (id, status) => dispatch(updatePropertyStatus({ id, status })),
    [dispatch],
  );
  const clearCreateError = useCallback(
    () => dispatch(clearCreateOwnerError()),
    [dispatch],
  );
  const clearStatusError = useCallback(
    () => dispatch(clearStatusUpdateError()),
    [dispatch],
  );

  const submitOwner = useCallback(
    async (payload) => {
      const result = await dispatch(createOwner(payload));
      if (createOwner.rejected.match(result)) return false;
      await Promise.all([dispatch(fetchOrganizations(1)), dispatch(fetchProperties(1))]);
      setActiveTab("Owners");
      setSearch("");
      return true;
    },
    [dispatch],
  );

  return {
    activeTab,
    admin,
    filteredOrganizations,
    filteredProperties,
    loadPage,
    search,
    setActiveTab: setTab,
    setSearch,
    submitOwner,
    updateOrganization,
    updateProperty,
    clearCreateError,
    clearStatusError,
  };
}

export { TABS };
export default useSuperAdminManagement;
