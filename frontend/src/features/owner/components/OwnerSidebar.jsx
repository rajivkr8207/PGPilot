import {
  BedDouble,
  Building2,
  CreditCard,
  FileWarning,
  Gauge,
  LayoutDashboard,
  LogOut,
  Shield,
  Utensils,
  Users,
  Wallet,
  Zap,
  X,
} from "lucide-react";

const navigation = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "properties", label: "Properties", icon: Building2 },
  { id: "residents", label: "Residents", icon: Users },
  { id: "rent", label: "Rent & payments", icon: CreditCard },
];

const managementNavigation = [
  { resource: "properties", label: "Properties", icon: Building2 },
  { resource: "managers", label: "Managers", icon: Shield },
  { resource: "rooms", label: "Rooms", icon: Building2 },
  { resource: "beds", label: "Beds", icon: BedDouble },
  { resource: "tenants", label: "Tenants", icon: Users },
  { resource: "rents", label: "Rent", icon: CreditCard },
  { resource: "deposits", label: "Deposits", icon: Wallet },
  { resource: "meter-readings", label: "Meter readings", icon: Gauge },
  { resource: "electric-bills", label: "Electric bills", icon: Zap },
  { resource: "payments", label: "Payments", icon: CreditCard },
  { resource: "complaints", label: "Complaints", icon: FileWarning },
  { resource: "food-menus", label: "Food menus", icon: Utensils },
];

function OwnerSidebar({
  activeSection,
  activeResource,
  mobileOpen,
  organizationName,
  userName,
  signingOut,
  onNavigate,
  onOpenManagement,
  onClose,
  onSignOut,
}) {
  const initials = userName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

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
        aria-label="Owner navigation"
      >
        <div className="flex items-center justify-between px-2">
          <button type="button" onClick={() => { onClose(); onNavigate("overview"); }} className="flex items-center gap-3 text-left">
            <span className="grid size-10 place-items-center rounded-xl bg-indigo-500 text-white">
              <Building2 size={21} />
            </span>
            <span className="text-lg font-bold tracking-tight">PGPilot</span>
          </button>
          <button
            type="button"
            className="grid size-9 place-items-center rounded-lg text-slate-300 hover:bg-slate-800 lg:hidden"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X size={19} />
          </button>
        </div>

        <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-3">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-indigo-500/20 text-sm font-semibold text-indigo-200">
              {initials || "O"}
            </span>
            <span className="min-w-0">
              <strong className="block truncate text-sm">{organizationName}</strong>
              <span className="mt-0.5 block text-xs text-slate-400">Owner workspace</span>
            </span>
          </div>
        </div>

        <p className="mb-2 mt-8 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
          Workspace
        </p>
        <nav className="grid gap-1">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button
              type="button"
              key={id}
              onClick={() => { onClose(); onNavigate(id); }}
              className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-left text-sm font-medium transition ${
                activeSection === id
                  ? "bg-indigo-500 text-white shadow-lg shadow-indigo-950/30"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
              aria-current={activeSection === id ? "page" : undefined}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>

        <p className="mb-2 mt-7 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
          Management
        </p>
        <nav className="grid max-h-[34vh] gap-1 overflow-y-auto">
          {managementNavigation.map(({ resource, label, icon: Icon }) => (
            <button
              type="button"
              key={resource}
              onClick={() => { onClose(); onOpenManagement(resource); }}
              className={`flex min-h-9 items-center gap-3 rounded-lg px-3 text-left text-sm font-medium ${
                activeResource === resource
                  ? "bg-indigo-500 text-white"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
              aria-current={activeResource === resource ? "page" : undefined}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </nav>

        <div className="mt-auto rounded-xl border border-slate-800 bg-slate-900/80 p-4">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold">
            <BedDouble size={17} className="text-emerald-300" />
            <span>Built for better living</span>
          </div>
          <p className="text-xs leading-5 text-slate-400">
            Keep your properties, residents, and rent activity in one place.
          </p>
          <button
            type="button"
            onClick={onSignOut}
            disabled={signingOut}
            className="mt-4 flex min-h-10 w-full items-center gap-2 rounded-lg border border-slate-700 px-3 text-sm font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-60"
          >
            <LogOut size={16} />
            {signingOut ? "Signing out..." : `Sign out${userName ? `, ${userName.split(" ")[0]}` : ""}`}
          </button>
        </div>
      </aside>
    </>
  );
}

export default OwnerSidebar;
