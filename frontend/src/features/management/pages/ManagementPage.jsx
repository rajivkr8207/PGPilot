import { useEffect, useState } from "react";
import { ArrowLeft, Menu, Plus, RefreshCw } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams, useSearchParams } from "react-router";
import Button from "../../../components/common/Button.jsx";
import { logout } from "../../auth/authThunk.js";
import ManagerSidebar from "../../manager/components/ManagerSidebar.jsx";
import OwnerSidebar from "../../owner/components/OwnerSidebar.jsx";
import BedManagementView from "../components/BedManagementView.jsx";
import RecordActionForm from "../components/RecordActionForm.jsx";
import ResourceForm from "../components/ResourceForm.jsx";
import RoomManagementView from "../components/RoomManagementView.jsx";
import ResourceTable from "../components/ResourceTable.jsx";
import {
  MANAGER_RESOURCES,
  OWNER_RESOURCES,
  RESOURCE_META,
  resourceActions,
} from "../managementConfig.js";
import useResourceManagement from "../hooks/useResourceManagement.js";

function ManagementPage() {
  const { resource } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const user = useSelector((state) => state.auth.user);
  const organizationName = useSelector((state) => state.owner.organization?.name);
  const [formState, setFormState] = useState({ open: false, mode: "create", record: null });
  const [actionState, setActionState] = useState({ open: false, record: null, kind: null });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const role = user?.role;
  const isOwner = role === "pgowner";
  const allowedResources = isOwner ? OWNER_RESOURCES : MANAGER_RESOURCES;
  const meta = RESOURCE_META[resource];
  const management = useResourceManagement(resource, role);
  const tenantManagement = useResourceManagement("tenants", role);
  const load = management.load;
  const loadOperations = management.loadOperations;
  const isVisualResource = resource === "rooms" || resource === "beds";

  useEffect(() => {
    if (!meta || !allowedResources.includes(resource)) {
      navigate(isOwner ? "/owner/dashboard" : "/manager/dashboard", { replace: true });
      return;
    }
    if (isVisualResource) loadOperations();
    else load(1);
  }, [allowedResources, isOwner, isVisualResource, load, loadOperations, meta, navigate, resource]);

  if (!meta || !allowedResources.includes(resource)) return null;

  const actions = resourceActions[resource] || {};
  const operationsData = management.operationsData;

  const refreshResource = () => (
    isVisualResource ? management.loadOperations() : management.load(management.pagination.page)
  );

  const openSection = (section) => {
    setMobileOpen(false);
    navigate(section === "dashboard" ? "/manager/dashboard" : `/manager/manage/${section}`);
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await dispatch(logout()).unwrap();
      navigate("/login", { replace: true });
    } catch (error) {
      window.dispatchEvent(new CustomEvent("pgpilot:toast", {
        detail: `Unable to sign out: ${error || "Please try again."}`,
      }));
      setSigningOut(false);
    }
  };

  const openForm = (mode, record = null, initialValues = {}) => {
    management.clearMutationError();
    setFormState({ open: true, mode, record, initialValues });
    management.loadOptions();
  };

  const handleSubmit = async (payload) => {
    const result =
      formState.mode === "create"
        ? await management.create(payload)
        : await management.update(formState.record._id, payload);
    if (result.meta.requestStatus !== "fulfilled") return false;
    await refreshResource();
    window.dispatchEvent(new CustomEvent("pgpilot:toast", {
      detail: `${meta.title} ${formState.mode === "create" ? "created" : "updated"} successfully.`,
    }));
    return true;
  };

  const handleDelete = async (record) => {
    if (!window.confirm(`Delete this ${resource.replace("-", " ")} record? This cannot be undone.`)) {
      return;
    }
    const result = await management.remove(record._id);
    if (result.meta.requestStatus === "fulfilled") {
      await refreshResource();
      window.dispatchEvent(new CustomEvent("pgpilot:toast", { detail: "Record deleted successfully." }));
    }
  };

  const handleStatusChange = async (record, status) => {
    const payload = resource === "food-menus" ? { isActive: status === "active" } : { status };
    const result = await management.update(record._id, payload);
    if (result.meta.requestStatus === "fulfilled") {
      await refreshResource();
      window.dispatchEvent(new CustomEvent("pgpilot:toast", { detail: "Status updated successfully." }));
    }
  };

  const handleCancelBill = async (record) => {
    if (!window.confirm("Cancel this electricity bill?")) return;
    const result = await management.action(record._id, "cancel");
    if (result.meta.requestStatus === "fulfilled") {
      await refreshResource();
      window.dispatchEvent(new CustomEvent("pgpilot:toast", { detail: "Electricity bill cancelled." }));
    }
  };

  const handleRecordAction = async (record, kind, payload) => {
    let result;
    if (kind === "tenant-vacate") {
      result = await tenantManagement.update(record._id, {
        ...payload,
        status: "vacated",
      });
    } else if (kind === "tenant-transfer") {
      result = await tenantManagement.action(record._id, "transfer", payload);
    } else {
      const action = kind === "rent-payment" || kind === "deposit-payment" ? "payment" : "settle";
      result = await management.action(record._id, action, payload);
    }
    if (result.meta.requestStatus !== "fulfilled") return false;
    await refreshResource();
    window.dispatchEvent(new CustomEvent("pgpilot:toast", {
      detail: "Transaction recorded successfully.",
    }));
    return true;
  };

  return (
    <div className="min-h-screen bg-page text-main">
      {isOwner ? (
        <OwnerSidebar
          activeSection=""
          activeResource={resource}
          mobileOpen={mobileOpen}
          organizationName={organizationName || "Your organization"}
          userName={user?.name || "PG Owner"}
          signingOut={signingOut}
          onNavigate={(section) => {
            setMobileOpen(false);
            navigate(`/owner/dashboard#${section}`);
          }}
          onOpenManagement={(nextResource) => {
            setMobileOpen(false);
            navigate(`/owner/manage/${nextResource}`);
          }}
          onClose={() => setMobileOpen(false)}
          onSignOut={handleSignOut}
        />
      ) : (
        <ManagerSidebar
          mobileOpen={mobileOpen}
          userName={user?.name || "Manager"}
          activeSection={resource}
          onNavigate={openSection}
          onClose={() => setMobileOpen(false)}
          onSignOut={handleSignOut}
          signingOut={signingOut}
        />
      )}

      <div className="min-h-screen min-w-0 lg:pl-72">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-surface/90 px-4 backdrop-blur sm:px-7">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="grid size-10 place-items-center rounded-lg border border-border text-[var(--text-secondary)] hover:bg-surface-soft lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={19} />
            </button>
            <button
              type="button"
              onClick={() => navigate(isOwner ? "/owner/dashboard" : "/manager/dashboard")}
              className="inline-flex items-center gap-2 text-sm font-medium text-[var(--text-secondary)] hover:text-main"
            >
              <ArrowLeft size={17} />
              <span className="hidden sm:inline">Back to dashboard</span>
              <span className="sm:hidden">Dashboard</span>
            </button>
            <span className="hidden text-xs font-medium text-[var(--text-secondary)] md:inline">
              / {meta.title}
            </span>
          </div>
          <span className="hidden text-xs font-medium text-[var(--text-secondary)] sm:inline">
            {isOwner ? "PG Owner" : "PG Manager"} workspace
          </span>
        </header>

        <main className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-7 sm:px-7 sm:py-9">
        <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-primary">
              {isOwner ? "Organization management" : "Assigned property operations"}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-main sm:text-3xl">{meta.title}</h1>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">{meta.description}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={refreshResource}
              loading={isVisualResource ? management.operationsStatus === "loading" : management.status === "loading"}
            >
              <RefreshCw size={16} /> Refresh
            </Button>
            {actions.canCreate && (
              <Button onClick={() => openForm("create")}>
                <Plus size={17} /> Add {meta.title.replace(/s$/, "").toLowerCase()}
              </Button>
            )}
          </div>
        </section>

        {management.mutationError && (
          <div className="flex items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300" role="alert">
            <span>{management.mutationError}</span>
            <button type="button" className="shrink-0 underline" onClick={management.clearMutationError}>Dismiss</button>
          </div>
        )}

        {resource === "rooms" ? (
          <RoomManagementView
            properties={operationsData.properties}
            rooms={operationsData.rooms}
            beds={operationsData.beds}
            tenants={operationsData.tenants}
            canDelete={role === "pgowner"}
            loading={management.operationsStatus === "loading"}
            error={management.operationsError}
            onRefresh={management.loadOperations}
            onCreate={(initialValues = {}) => openForm("create", null, initialValues)}
            onEdit={(record) => openForm("edit", record)}
            onStatusChange={(record, status) => (
              status === "maintenance"
                ? openForm("edit", record, { status })
                : handleStatusChange(record, status)
            )}
            onCreateBed={(room) => openForm("create", null, {
              propertyId: room.propertyId?._id || room.propertyId,
              roomId: room._id,
            })}
            onViewBeds={(room) => navigate(`/${isOwner ? "owner" : "manager"}/manage/beds?roomId=${room._id}`)}
            onDelete={handleDelete}
          />
        ) : resource === "beds" ? (
          <BedManagementView
            properties={operationsData.properties}
            rooms={operationsData.rooms}
            beds={operationsData.beds}
            tenants={operationsData.tenants}
            canDelete={actions.canDelete}
            loading={management.operationsStatus === "loading"}
            error={management.operationsError}
            initialRoomId={searchParams.get("roomId") || ""}
            onRefresh={management.loadOperations}
            onCreate={(initialValues = {}) => openForm("create", null, initialValues)}
            onEdit={(record, initialValues = {}) => openForm("edit", record, initialValues)}
            onStatusChange={handleStatusChange}
            onDelete={handleDelete}
            onAssign={(bed) => openForm("create", null, {
              propertyId: bed.propertyId?._id || bed.propertyId,
              roomId: bed.roomId?._id || bed.roomId,
              bedId: bed._id,
            })}
            onTransfer={(record, beds) => {
              management.clearMutationError();
              setActionState({ open: true, record, kind: "tenant-transfer", options: { beds } });
            }}
            onVacate={(record) => {
              management.clearMutationError();
              setActionState({ open: true, record, kind: "tenant-vacate", options: {} });
            }}
          />
        ) : (
          <ResourceTable
            resource={resource}
            role={role}
            records={management.records}
            pagination={management.pagination}
            loading={management.status === "loading"}
            saving={management.saving}
            error={management.error}
            onPageChange={management.load}
            onEdit={(record) => openForm("edit", record)}
            onDelete={handleDelete}
            onStatusChange={handleStatusChange}
            onCancelBill={handleCancelBill}
            onRecordAction={(record, kind) => {
              management.clearMutationError();
              setActionState({ open: true, record, kind, options: {} });
            }}
          />
        )}
        </main>
      </div>

      {formState.open && <ResourceForm
        key={`${resource}-${formState.mode}-${formState.record?._id || "new"}`}
        open={formState.open}
        resource={resource}
        mode={formState.mode}
        record={formState.record}
        initialValues={formState.initialValues}
        options={management.options[resource] || {}}
        optionsLoading={management.optionsStatus === "loading"}
        optionsError={management.optionsError}
        saving={management.saving}
        error={management.mutationError}
        onClose={() => setFormState({ open: false, mode: "create", record: null })}
        onSubmit={handleSubmit}
      />}
      {actionState.open && <RecordActionForm
        key={`${actionState.kind}-${actionState.record?._id}`}
        open={actionState.open}
        kind={actionState.kind}
        record={actionState.record}
        options={actionState.options}
        saving={management.saving}
        error={management.mutationError}
        onClose={() => setActionState({ open: false, record: null, kind: null })}
        onSubmit={(payload) => handleRecordAction(actionState.record, actionState.kind, payload)}
      />}
    </div>
  );
}

export default ManagementPage;
