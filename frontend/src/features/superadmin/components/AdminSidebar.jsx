import {
  Building2,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { Link } from "react-router";

const navigation = [
  { label: "Owners", icon: Users },
  { label: "Organizations", icon: Building2 },
  { label: "Properties", icon: LayoutDashboard },
];

function AdminSidebar({ activeTab, onNavigate, user, onSignOut, mobileOpen, onClose }) {
  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
          aria-label="Close navigation"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-border bg-surface px-5 py-6 transition-transform lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="Super Admin navigation"
      >
        <div className="flex items-center justify-between">
          <Link to="/superadmin/dashboard" className="flex items-center gap-3 font-bold tracking-tight text-main">
            <span className="grid size-10 place-items-center rounded-xl bg-primary text-white">
              <Building2 size={20} />
            </span>
            <span className="text-lg">PG<span className="text-primary">Pilot</span></span>
          </Link>
          <button
            type="button"
            className="grid size-9 place-items-center rounded-lg text-[var(--text-secondary)] hover:bg-surface-soft lg:hidden"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X size={19} />
          </button>
        </div>

        <div className="mt-9 rounded-xl border border-border bg-surface-soft/70 p-3">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-700">
              <ShieldCheck size={19} />
            </span>
            <span className="min-w-0">
              <strong className="block truncate text-sm text-main">Platform admin</strong>
              <span className="block truncate text-xs text-[var(--text-secondary)]">Super Admin workspace</span>
            </span>
          </div>
        </div>

        <p className="mb-2 mt-8 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
          Platform
        </p>
        <nav className="grid gap-1">
          {navigation.map(({ label, icon: Icon }) => (
            <button
              type="button"
              key={label}
              onClick={() => {
                onNavigate(label);
                onClose();
              }}
              className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-left text-sm font-medium transition-colors ${
                activeTab === label
                  ? "bg-blue-50 text-primary dark:bg-blue-950/40"
                  : "text-[var(--text-secondary)] hover:bg-surface-soft hover:text-main"
              }`}
              aria-current={activeTab === label ? "page" : undefined}
            >
              <Icon size={18} strokeWidth={1.9} />
              {label}
            </button>
          ))}
        </nav>

        <div className="mt-auto border-t border-border pt-4">
          <div className="mb-3 flex min-w-0 items-center gap-3 px-2">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-slate-200 text-sm font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-100">
              {(user?.name || "A").slice(0, 1).toUpperCase()}
            </span>
            <span className="min-w-0">
              <strong className="block truncate text-sm text-main">{user?.name || "Administrator"}</strong>
              <span className="block truncate text-xs text-[var(--text-secondary)]">{user?.email || "Super Admin"}</span>
            </span>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30"
          >
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}

export default AdminSidebar;
