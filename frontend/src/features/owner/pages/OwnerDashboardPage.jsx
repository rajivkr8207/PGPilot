import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router";
import {
  BedDouble,
  Menu,
  RefreshCw,
  Users,
  Wallet,
  Building2,
} from "lucide-react";
import Button from "../../../components/common/Button.jsx";
import { logout } from "../../auth/authThunk.js";
import OwnerDashboardSections from "../components/OwnerDashboardSections.jsx";
import OwnerSidebar from "../components/OwnerSidebar.jsx";
import OwnerStatCard from "../components/OwnerStatCard.jsx";
import useOwnerDashboard from "../hooks/useOwnerDashboard.js";

const monthFormatter = new Intl.DateTimeFormat("en-IN", { month: "long" });

function OwnerDashboardPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector((state) => state.auth.user);
  const [activeSection, setActiveSection] = useState("overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const dashboard = useOwnerDashboard();

  useEffect(() => {
    const section = location.hash.slice(1);
    if (!section) return undefined;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(section)?.scrollIntoView({ behavior: "smooth", block: "start" });
      setActiveSection(section);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [location.hash]);

  const userName = user?.name || "PG Owner";
  const organizationName = dashboard.organization?.name || "Your organization";
  const occupiedPercent = dashboard.bedCount
    ? Math.round((dashboard.occupiedBedCount / dashboard.bedCount) * 100)
    : null;

  const navigateSection = (section) => {
    setActiveSection(section);
    setMobileOpen(false);
    document.getElementById(section)?.scrollIntoView({ behavior: "smooth", block: "start" });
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

  const stats = [
    {
      title: "Properties",
      value: dashboard.propertyCount.toLocaleString("en-IN"),
      note: `${dashboard.properties.length} shown in your portfolio`,
      icon: Building2,
      tone: "blue",
    },
    {
      title: "Active residents",
      value: dashboard.activeTenantCount.toLocaleString("en-IN"),
      note: "Currently checked in",
      icon: Users,
      tone: "violet",
    },
    {
      title: "Bed occupancy",
      value: occupiedPercent === null ? "—" : `${occupiedPercent}%`,
      note: `${dashboard.occupiedBedCount} occupied of ${dashboard.bedCount} beds`,
      icon: BedDouble,
      tone: "green",
    },
    {
      title: "Rent records",
      value: dashboard.currentMonthRentCount.toLocaleString("en-IN"),
      note: dashboard.billingMonth
        ? `${monthFormatter.format(new Date(dashboard.billingYear, dashboard.billingMonth - 1))} billing period`
        : "Current billing period",
      icon: Wallet,
      tone: "amber",
    },
  ];

  return (
    <div className="min-h-screen bg-page text-main">
      <OwnerSidebar
        activeSection={activeSection}
        mobileOpen={mobileOpen}
        organizationName={organizationName}
        userName={userName}
        signingOut={signingOut}
        onNavigate={navigateSection}
        onOpenManagement={(resource) => navigate(`/owner/manage/${resource}`)}
        onClose={() => setMobileOpen(false)}
        onSignOut={handleSignOut}
      />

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
            <span className="text-xs text-[var(--text-secondary)] sm:text-sm">Owner workspace /</span>
            <span className="text-sm font-semibold text-main">Overview</span>
          </div>
          <span className="hidden max-w-56 truncate rounded-full border border-border bg-page px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] sm:inline">
            {organizationName}
          </span>
        </header>

        <main className="mx-auto grid w-full max-w-[1500px] gap-7 px-4 py-7 sm:px-7 sm:py-9">
          <section id="overview" className="scroll-mt-24">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-primary">PG owner dashboard</p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-main sm:text-3xl">
                  Welcome back, {userName}
                </h1>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">
                  A live overview of your properties, residents, and rent activity.
                </p>
              </div>
              <Button
                variant="secondary"
                onClick={dashboard.refresh}
                loading={dashboard.status === "loading"}
                disabled={dashboard.status === "loading"}
              >
                <RefreshCw size={16} /> Refresh dashboard
              </Button>
            </div>
          </section>

          {dashboard.error && (
            <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300 sm:flex-row sm:items-center sm:justify-between" role="alert">
              <span>{dashboard.error}</span>
              <button
                type="button"
                className="shrink-0 font-semibold underline underline-offset-2"
                onClick={dashboard.refresh}
              >
                Try again
              </button>
            </div>
          )}

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Portfolio metrics">
            {stats.map((stat) => <OwnerStatCard key={stat.title} {...stat} />)}
          </section>

          {dashboard.status === "loading" && !dashboard.organization ? (
            <div className="grid gap-4 rounded-2xl border border-border bg-surface p-6 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((item) => (
                <div key={item} className="h-28 animate-pulse rounded-xl bg-surface-soft" />
              ))}
            </div>
          ) : (
            <OwnerDashboardSections
              properties={dashboard.properties}
              tenants={dashboard.tenants}
              rents={dashboard.rents}
              propertyCount={dashboard.propertyCount}
              tenantCount={dashboard.activeTenantCount}
              rentCount={dashboard.currentMonthRentCount}
            />
          )}

          <footer className="flex flex-col gap-1 border-t border-border pt-5 text-xs text-[var(--text-secondary)] sm:flex-row sm:items-center sm:justify-between">
            <span>© {new Date().getFullYear()} PGPilot · {organizationName}</span>
            <span>Property and resident data is scoped to your account.</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

export default OwnerDashboardPage;
