import {
  BedDouble,
  BookOpen,
  Building2,
  CreditCard,
  FileWarning,
  Gauge,
  LayoutDashboard,
  LogOut,
  Users,
  X,
  Zap,
} from "lucide-react";

const navigation = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "rooms", label: "Rooms", icon: Building2 },
  { id: "beds", label: "Beds", icon: BedDouble },
  { id: "tenants", label: "Tenants", icon: Users },
  { id: "rents", label: "Rent", icon: CreditCard },
  { id: "meter-readings", label: "Meter readings", icon: Gauge },
  { id: "electric-bills", label: "Electric bills", icon: Zap },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "complaints", label: "Complaints", icon: FileWarning },
  { id: "food-menus", label: "Food menus", icon: BookOpen },
];

function ManagerSidebar({
  mobileOpen,
  userName,
  activeSection,
  onNavigate,
  onClose,
  onSignOut,
  signingOut,
}) {
  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
          onClick={onClose}
          aria-label="Close navigation"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col overflow-y-auto bg-slate-950 px-4 py-5 text-white transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="Manager navigation"
      >
        <div className="flex items-center justify-between px-2">
          <span className="flex items-center gap-3 text-lg font-bold">
            <span className="grid size-10 place-items-center rounded-xl bg-emerald-500 text-white">
              <Building2 size={21} />
            </span>
            PGPilot
          </span>
          <button type="button" className="grid size-9 place-items-center rounded-lg text-slate-300 hover:bg-slate-800 lg:hidden" onClick={onClose} aria-label="Close navigation">
            <X size={19} />
          </button>
        </div>
        <div className="mt-7 rounded-xl border border-slate-800 bg-slate-900 p-3">
          <p className="text-xs text-slate-400">Signed in as</p>
          <p className="mt-1 truncate text-sm font-semibold">{userName}</p>
          <p className="mt-0.5 text-xs text-emerald-300">Property manager</p>
        </div>
        <nav className="mt-7 grid gap-1 overflow-y-auto" aria-label="Operations">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button
              type="button"
              key={id}
              onClick={() => onNavigate(id)}
              className={`flex min-h-10 items-center gap-3 rounded-lg px-3 text-left text-sm font-medium ${
                activeSection === id
                  ? "bg-emerald-600 text-white"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
              aria-current={activeSection === id ? "page" : undefined}
            >
              <Icon size={17} /> {label}
            </button>
          ))}
        </nav>
        <button type="button" onClick={onSignOut} disabled={signingOut} className="mt-auto flex min-h-10 items-center gap-2 rounded-lg border border-slate-700 px-3 text-sm text-slate-200 hover:bg-slate-800 disabled:opacity-60">
          <LogOut size={16} /> {signingOut ? "Signing out..." : "Sign out"}
        </button>
      </aside>
    </>
  );
}

export default ManagerSidebar;
