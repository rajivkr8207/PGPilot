import { useEffect, useState } from "react";
import { ArrowLeft, Menu, Plus, RefreshCw } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router";
import Button from "../../../components/common/Button.jsx";
import { logout } from "../../auth/authThunk.js";
import ManagerSidebar from "../../manager/components/ManagerSidebar.jsx";
import OwnerSidebar from "../../owner/components/OwnerSidebar.jsx";
import RecordActionForm from "../components/RecordActionForm.jsx";
import ResourceForm from "../components/ResourceForm.jsx";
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
  const load = management.load;

  useEffect(() => {
    if (!meta || !allowedResources.includes(resource)) {
      navigate(isOwner ? "/owner/dashboard" : "/manager/dashboard", { replace: true });
      return;
    }
    load(1);
  }, [allowedResources, isOwner, load, meta, navigate, resource]);

  if (!meta || !allowedResources.includes(resource)) return null;

  const actions = resourceActions[resource] || {};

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

  const openForm = (mode, record = null) => {
    management.clearMutationError();
    setFormState({ open: true, mode, record });
    management.loadOptions();
  };

  const handleSubmit = async (payload) => {
    const result =
      formState.mode === "create"
        ? await management.create(payload)
        : await management.update(formState.record._id, payload);
    if (result.meta.requestStatus !== "fulfilled") return false;
    await management.load(management.pagination.page);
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
      await management.load(management.pagination.page);
      window.dispatchEvent(new CustomEvent("pgpilot:toast", { detail: "Record deleted successfully." }));
    }
  };

  const handleStatusChange = async (record, status) => {
    const payload = resource === "food-menus" ? { isActive: status === "active" } : { status };
    const result = await management.update(record._id, payload);
    if (result.meta.requestStatus === "fulfilled") {
      await management.load(management.pagination.page);
      window.dispatchEvent(new CustomEvent("pgpilot:toast", { detail: "Status updated successfully." }));
    }
  };

  const handleCancelBill = async (record) => {
    if (!window.confirm("Cancel this electricity bill?")) return;
    const result = await management.action(record._id, "cancel");
    if (result.meta.requestStatus === "fulfilled") {
      await management.load(management.pagination.page);
      window.dispatchEvent(new CustomEvent("pgpilot:toast", { detail: "Electricity bill cancelled." }));
    }
  };

  const handleRecordAction = async (record, kind, payload) => {
    const action = kind === "rent-payment" ? "payment" : kind === "deposit-payment" ? "payment" : "settle";
    const result = await management.action(record._id, action, payload);
    if (result.meta.requestStatus !== "fulfilled") return false;
    await management.load(management.pagination.page);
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
              onClick={() => management.load(management.pagination.page)}
              loading={management.status === "loading"}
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
            setActionState({ open: true, record, kind });
          }}
        />
        </main>
      </div>

      {formState.open && <ResourceForm
        key={`${resource}-${formState.mode}-${formState.record?._id || "new"}`}
        open={formState.open}
        resource={resource}
        mode={formState.mode}
        record={formState.record}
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
        saving={management.saving}
        error={management.mutationError}
        onClose={() => setActionState({ open: false, record: null, kind: null })}
        onSubmit={(payload) => handleRecordAction(actionState.record, actionState.kind, payload)}
      />}
    </div>
  );
}

export default ManagementPage;
