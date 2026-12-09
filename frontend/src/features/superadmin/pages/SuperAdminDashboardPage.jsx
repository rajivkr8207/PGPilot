import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router";
import {
  Building2,
  CheckCircle2,
  Menu,
  Plus,
  Search,
  RefreshCw,
  Users,
} from "lucide-react";
import Button from "../../../components/common/Button.jsx";
import InputField from "../../../components/common/InputField.jsx";
import { logout } from "../../auth/authThunk.js";
import AdminSidebar from "../components/AdminSidebar.jsx";
import ManagementTable from "../components/ManagementTable.jsx";
import OwnerOnboardingModal from "../components/OwnerOnboardingModal.jsx";
import useSuperAdminManagement, { TABS } from "../hooks/useSuperAdminManagement.js";

function StatusPill({ status }) {
  const styles = {
    active: "bg-green-50 text-green-700 ring-green-600/20 dark:bg-green-950/30 dark:text-green-300",
    inactive: "bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-300",
    suspended: "bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-950/30 dark:text-red-300",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium capitalize ring-1 ring-inset ${styles[status] || styles.inactive}`}>
      <span className={`size-1.5 rounded-full ${status === "active" ? "bg-green-500" : status === "suspended" ? "bg-red-500" : "bg-slate-400"}`} />
      {status || "unknown"}
    </span>
  );
}

function ContactDetails({ name, email, phone }) {
  return (
    <div className="min-w-40">
      <strong className="block font-medium text-main">{name || "—"}</strong>
      <span className="mt-0.5 block text-xs text-[var(--text-secondary)]">{email || phone || "No contact details"}</span>
    </div>
  );
}

function SuperAdminDashboardPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const {
    activeTab,
    admin,
    filteredOrganizations,
    filteredProperties,
    loadPage,
    search,
    setActiveTab,
    setSearch,
    submitOwner,
    updateOrganization,
    updateProperty,
    clearCreateError,
    clearStatusError,
  } = useSuperAdminManagement();

  const isProperties = activeTab === "Properties";
  const isOwnerList = activeTab === "Owners";
  const loading = isProperties
    ? admin.propertiesStatus === "loading"
    : admin.organizationsStatus === "loading";
  const error = isProperties ? admin.propertiesError : admin.organizationsError;
  const pagination = isProperties ? admin.propertyPagination : admin.organizationPagination;
  const rows = isProperties ? filteredProperties : filteredOrganizations;

  const toggleOrganization = async (organization) => {
    const status = organization.status === "active" ? "suspended" : "active";
    const result = await updateOrganization(organization._id, status);
    if (result.meta.requestStatus === "fulfilled") {
      window.dispatchEvent(new CustomEvent("pgpilot:toast", {
        detail: `${organization.name} is now ${status}.`,
      }));
    }
  };

  const toggleProperty = async (property) => {
    const status = property.status === "active" ? "inactive" : "active";
    const result = await updateProperty(property._id, status);
    if (result.meta.requestStatus === "fulfilled") {
      window.dispatchEvent(new CustomEvent("pgpilot:toast", {
        detail: `${property.name} is now ${status}.`,
      }));
    }
  };

  const handleSignOut = async () => {
    try {
      await dispatch(logout()).unwrap();
      navigate("/login", { replace: true });
    } catch (logoutError) {
      window.dispatchEvent(new CustomEvent("pgpilot:toast", {
        detail: `Unable to sign out: ${logoutError || "Please try again."}`,
      }));
    }
  };

  const organizationColumns = isOwnerList
    ? [
        {
          key: "owner",
          label: "PG owner",
          render: (organization) => (
            <ContactDetails
              name={organization.ownerId?.name}
              email={organization.ownerId?.email}
              phone={organization.ownerId?.phone}
            />
          ),
        },
        {
          key: "organization",
          label: "Organization",
          render: (organization) => (
            <div>
              <strong className="font-medium text-main">{organization.name}</strong>
              <span className="mt-0.5 block text-xs text-[var(--text-secondary)]">
                {[organization.city, organization.state].filter(Boolean).join(", ") || "Location not provided"}
              </span>
            </div>
          ),
        },
        {
          key: "contact",
          label: "Organization contact",
          render: (organization) => (
            <ContactDetails name={organization.phone} email={organization.email} />
          ),
        },
        { key: "status", label: "Status", render: (organization) => <StatusPill status={organization.status} /> },
        {
          key: "action",
          label: "Action",
          render: (organization) => (
            <button
              type="button"
              onClick={() => toggleOrganization(organization)}
              disabled={admin.statusUpdateId === organization._id}
              className="text-xs font-semibold text-primary hover:underline disabled:opacity-50"
            >
              {organization.status === "active" ? "Suspend" : "Activate"}
            </button>
          ),
        },
      ]
    : [
        {
          key: "organization",
          label: "Organization",
          render: (organization) => <strong className="font-medium text-main">{organization.name}</strong>,
        },
        {
          key: "owner",
          label: "Owner",
          render: (organization) => (
            <ContactDetails
              name={organization.ownerId?.name}
              email={organization.ownerId?.email}
              phone={organization.ownerId?.phone}
            />
          ),
        },
        {
          key: "location",
          label: "Location",
          render: (organization) =>
            [organization.city, organization.state].filter(Boolean).join(", ") || "—",
        },
        { key: "status", label: "Status", render: (organization) => <StatusPill status={organization.status} /> },
        {
          key: "action",
          label: "Action",
          render: (organization) => (
            <button
              type="button"
              onClick={() => toggleOrganization(organization)}
              disabled={admin.statusUpdateId === organization._id}
              className="text-xs font-semibold text-primary hover:underline disabled:opacity-50"
            >
              {organization.status === "active" ? "Suspend" : "Activate"}
            </button>
          ),
        },
      ];

  const propertyColumns = [
    {
      key: "property",
      label: "Property",
      render: (property) => (
        <div>
          <strong className="font-medium text-main">{property.name}</strong>
          <span className="mt-0.5 block text-xs capitalize text-[var(--text-secondary)]">
            {(property.genderType || "property").replace("_", " ")} · {property.totalFloors || 1} floors
          </span>
        </div>
      ),
    },
    {
      key: "organization",
      label: "Organization",
      render: (property) => property.organizationId?.name || "—",
    },
    {
      key: "owner",
      label: "Owner",
      render: (property) => (
        <ContactDetails
          name={property.ownerId?.name}
          email={property.ownerId?.email}
          phone={property.ownerId?.phone}
        />
      ),
    },
    {
      key: "location",
      label: "Location",
      render: (property) => (
        <div>
          <span className="block">{[property.city, property.state].filter(Boolean).join(", ") || "—"}</span>
          <span className="mt-0.5 block text-xs text-[var(--text-secondary)]">{property.address}</span>
        </div>
      ),
    },
    { key: "status", label: "Status", render: (property) => <StatusPill status={property.status} /> },
    {
      key: "action",
      label: "Action",
      render: (property) => (
        <button
          type="button"
          onClick={() => toggleProperty(property)}
          disabled={admin.statusUpdateId === property._id}
          className="text-xs font-semibold text-primary hover:underline disabled:opacity-50"
        >
          {property.status === "active" ? "Deactivate" : "Activate"}
        </button>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-page text-main">
      <AdminSidebar
        activeTab={activeTab}
        onNavigate={setActiveTab}
        user={user}
        onSignOut={handleSignOut}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />
      <div className="min-h-screen lg:pl-72">
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-border bg-surface/90 px-4 backdrop-blur sm:px-7">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="grid size-10 place-items-center rounded-lg border border-border text-[var(--text-secondary)] hover:bg-surface-soft lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={19} />
            </button>
            <span className="hidden text-sm text-[var(--text-secondary)] sm:inline">Platform /</span>
            <span className="text-sm font-semibold text-main">{activeTab}</span>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-border bg-surface px-2.5 py-1.5">
            <span className="grid size-7 place-items-center rounded-full bg-violet-100 text-violet-700">
              <CheckCircle2 size={15} />
            </span>
            <span className="hidden text-xs font-medium text-[var(--text-secondary)] sm:inline">Super Admin</span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] px-4 py-7 sm:px-7 sm:py-9">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-medium text-primary">Platform management</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-main sm:text-3xl">
                {activeTab === "Owners" ? "PG owners" : activeTab}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--text-secondary)]">
                Manage PG owners and keep their organizations and properties organized from one workspace.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => loadPage(pagination.page)}>
                <RefreshCw size={16} /> Refresh
              </Button>
              <Button onClick={() => setOnboardingOpen(true)}>
                <Plus size={17} /> Add owner
              </Button>
            </div>
          </div>

          <section className="mt-7 grid gap-4 sm:grid-cols-3" aria-label="Platform totals">
            <article className="rounded-xl border border-border bg-surface p-5 shadow-soft">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[var(--text-secondary)]">PG owners</span>
                <span className="grid size-9 place-items-center rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"><Users size={18} /></span>
              </div>
              <strong className="mt-3 block text-2xl font-bold text-main">{admin.organizationPagination.total}</strong>
              <span className="mt-1 block text-xs text-[var(--text-secondary)]">Accounts onboarded with an organization</span>
            </article>
            <article className="rounded-xl border border-border bg-surface p-5 shadow-soft">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[var(--text-secondary)]">Organizations</span>
                <span className="grid size-9 place-items-center rounded-lg bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300"><Building2 size={18} /></span>
              </div>
              <strong className="mt-3 block text-2xl font-bold text-main">{admin.organizationPagination.total}</strong>
              <span className="mt-1 block text-xs text-[var(--text-secondary)]">One organization per PG owner</span>
            </article>
            <article className="rounded-xl border border-border bg-surface p-5 shadow-soft">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[var(--text-secondary)]">Properties</span>
                <span className="grid size-9 place-items-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"><Building2 size={18} /></span>
              </div>
              <strong className="mt-3 block text-2xl font-bold text-main">{admin.propertyPagination.total}</strong>
              <span className="mt-1 block text-xs text-[var(--text-secondary)]">Registered across the platform</span>
            </article>
          </section>

          <section className="mt-8">
            <div className="mb-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap gap-1 rounded-xl border border-border bg-surface p-1">
                {TABS.map((tab) => (
                  <button
                    type="button"
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                      activeTab === tab
                        ? "bg-primary text-white shadow-sm"
                        : "text-[var(--text-secondary)] hover:bg-surface-soft hover:text-main"
                    }`}
                    aria-pressed={activeTab === tab}
                  >
                    {tab}
                    {tab === "Owners" && (
                      <span className={`ml-2 rounded-full px-1.5 py-0.5 text-xs ${activeTab === tab ? "bg-white/20" : "bg-surface-soft"}`}>
                        {admin.organizationPagination.total}
                      </span>
                    )}
                  </button>
                ))}
              </div>
              <div className="w-full lg:max-w-xs">
                <InputField
                  aria-label={`Search ${activeTab.toLowerCase()}`}
                  placeholder={isProperties ? "Search properties…" : "Search owners or organizations…"}
                  leadingIcon={Search}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
            </div>

            {admin.statusUpdateError && (
              <div className="mb-4 flex items-start justify-between gap-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300" role="alert">
                <span>{admin.statusUpdateError}</span>
                <button type="button" onClick={clearStatusError} className="shrink-0 font-semibold underline">Dismiss</button>
              </div>
            )}

            <ManagementTable
              columns={isProperties ? propertyColumns : organizationColumns}
              rows={rows}
              rowKey={(row) => row._id}
              loading={loading}
              error={error}
              pagination={pagination}
              onPageChange={loadPage}
              onRetry={() => loadPage(pagination.page)}
              emptyTitle={search ? "No matching records" : isOwnerList ? "No PG owners yet" : "No organizations yet"}
            />
          </section>

          <footer className="mt-8 flex flex-col gap-2 border-t border-border pt-5 text-xs text-[var(--text-secondary)] sm:flex-row sm:items-center sm:justify-between">
            <span>© {new Date().getFullYear()} PGPilot · Platform administration</span>
            <span>Owner onboarding creates the owner, organization, and first property together.</span>
          </footer>
        </main>
      </div>

      <OwnerOnboardingModal
        open={onboardingOpen}
        onClose={() => setOnboardingOpen(false)}
        onSubmit={submitOwner}
        onClearError={clearCreateError}
      />
    </div>
  );
}

export default SuperAdminDashboardPage;
