import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router";
import { AlertCircle, Building2, Menu, RefreshCw, Users, Zap } from "lucide-react";
import Button from "../../../components/common/Button.jsx";
import { logout } from "../../auth/authThunk.js";
import ManagerSidebar from "../components/ManagerSidebar.jsx";
import useManagerDashboard from "../hooks/useManagerDashboard.js";

function ManagerDashboardPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("dashboard");
  const [signingOut, setSigningOut] = useState(false);
  const dashboard = useManagerDashboard();

  const openSection = (section) => {
    setActiveSection(section);
    setMobileOpen(false);
    if (section !== "dashboard") navigate(`/manager/manage/${section}`);
    else navigate("/manager/dashboard");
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

  const cards = [
    { label: "Assigned properties", value: dashboard.properties.length, icon: Building2, color: "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300" },
    { label: "Active residents", value: dashboard.activeTenantCount, icon: Users, color: "bg-violet-100 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300" },
    { label: "Open complaints", value: dashboard.openComplaintCount, icon: AlertCircle, color: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300" },
  ];

  return (
    <div className="min-h-screen bg-page text-main">
      <ManagerSidebar
        mobileOpen={mobileOpen}
        userName={user?.name || "Manager"}
        activeSection={activeSection}
        onNavigate={openSection}
        onClose={() => setMobileOpen(false)}
        onSignOut={handleSignOut}
        signingOut={signingOut}
      />
      <div className="min-h-screen min-w-0 lg:pl-72">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-surface/90 px-4 backdrop-blur sm:px-7">
          <div className="flex items-center gap-3">
            <button type="button" className="grid size-10 place-items-center rounded-lg border border-border lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
              <Menu size={19} />
            </button>
            <span className="text-xs text-[var(--text-secondary)] sm:text-sm">Manager workspace /</span>
            <span className="text-sm font-semibold">Dashboard</span>
          </div>
          <Button variant="secondary" onClick={dashboard.refresh} loading={dashboard.status === "loading"}>
            <RefreshCw size={16} /> Refresh
          </Button>
        </header>

        <main className="mx-auto grid w-full max-w-[1400px] gap-7 px-4 py-7 sm:px-7 sm:py-9">
          <section>
            <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">Daily operations</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Welcome, {user?.name || "Manager"}</h1>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">Your view is limited to properties assigned to you.</p>
          </section>

          {dashboard.error && (
            <div className="flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300" role="alert">
              <span>{dashboard.error}</span>
              <button type="button" className="font-semibold underline" onClick={dashboard.refresh}>Try again</button>
            </div>
          )}

          <section className="grid gap-4 sm:grid-cols-3">
            {cards.map(({ label, value, icon: Icon, color }) => (
              <article key={label} className="rounded-2xl border border-border bg-surface p-5 shadow-soft">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-[var(--text-secondary)]">{label}</p>
                  <span className={`grid size-10 place-items-center rounded-xl ${color}`}><Icon size={19} /></span>
                </div>
                <p className="mt-3 text-3xl font-bold">{Number(value).toLocaleString("en-IN")}</p>
              </article>
            ))}
          </section>

          <section className="grid gap-6 xl:grid-cols-2">
            <article className="rounded-2xl border border-border bg-surface p-5 shadow-soft">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-semibold">Assigned properties</h2>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">Only properties assigned to your account.</p>
                </div>
                <Building2 size={19} className="text-primary" />
              </div>
              <div className="grid gap-2">
                {dashboard.properties.map((property) => (
                  <div key={property._id} className="flex items-center justify-between rounded-xl bg-page px-4 py-3">
                    <span>
                      <strong className="block text-sm">{property.name}</strong>
                      <span className="mt-0.5 block text-xs text-[var(--text-secondary)]">{property.city || "Location not set"}</span>
                    </span>
                    <span className="text-xs font-medium capitalize text-emerald-700 dark:text-emerald-300">Assigned</span>
                  </div>
                ))}
                {!dashboard.properties.length && <p className="py-7 text-center text-sm text-[var(--text-secondary)]">No active property assignments found.</p>}
              </div>
            </article>

            <article className="rounded-2xl border border-border bg-surface p-5 shadow-soft">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-semibold">Recent meter readings</h2>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">Latest readings for your assigned properties.</p>
                </div>
                <Zap size={19} className="text-amber-500" />
              </div>
              <div className="divide-y divide-border">
                {dashboard.readings.map((reading) => (
                  <div key={reading._id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{reading.propertyId?.name || "Property"} · Room {reading.roomId?.roomNumber || "—"}</p>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        {reading.readingDate ? new Date(reading.readingDate).toLocaleDateString("en-IN") : "Date unavailable"}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold">{reading.unitsConsumed ?? 0} units</span>
                  </div>
                ))}
                {!dashboard.readings.length && <p className="py-7 text-center text-sm text-[var(--text-secondary)]">No meter readings yet.</p>}
              </div>
            </article>
          </section>

          <section className="rounded-2xl border border-border bg-surface p-5 shadow-soft">
            <div className="mb-4">
              <h2 className="font-semibold">Complaints to review</h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">Update status and resolution notes from the complaints page.</p>
            </div>
            <div className="divide-y divide-border">
              {dashboard.complaints.map((complaint) => (
                <div key={complaint._id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold">{complaint.title}</p>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">{complaint.propertyId?.name || "Property"} · {complaint.tenantId?.userId?.name || "Resident"} · {complaint.category}</p>
                  </div>
                  <span className="w-fit rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold capitalize text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                    {String(complaint.status || "open").replace("_", " ")}
                  </span>
                </div>
              ))}
              {!dashboard.complaints.length && <p className="py-7 text-center text-sm text-[var(--text-secondary)]">No complaints found.</p>}
            </div>
            <Button className="mt-4" variant="secondary" onClick={() => openSection("complaints")}>Manage complaints</Button>
          </section>
        </main>
      </div>
    </div>
  );
}

export default ManagerDashboardPage;
