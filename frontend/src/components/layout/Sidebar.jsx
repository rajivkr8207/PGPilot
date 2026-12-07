import {
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  CircleHelp,
  CreditCard,
  FileText,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
  Wrench,
  X,
} from "lucide-react";

const navigationByRole = {
  superadmin: [
    { label: "Overview", icon: LayoutDashboard },
    { label: "Properties", icon: Building2, count: "248" },
    { label: "Users & access", icon: Users },
    { label: "Transactions", icon: CreditCard },
    { label: "Analytics", icon: BarChart3 },
  ],
  pgowner: [
    { label: "Overview", icon: LayoutDashboard },
    { label: "My properties", icon: Building2 },
    { label: "Residents", icon: Users },
    { label: "Rent & payments", icon: Wallet },
    { label: "Reports", icon: FileText },
  ],
  pgmanager: [
    { label: "Overview", icon: LayoutDashboard },
    { label: "Residents", icon: Users },
    { label: "Move-ins & outs", icon: CalendarDays },
    { label: "Maintenance", icon: Wrench, count: "7" },
    { label: "Payments", icon: Wallet },
  ],
  tenant: [
    { label: "Overview", icon: LayoutDashboard },
    { label: "My stay", icon: Building2 },
    { label: "Payments", icon: CreditCard },
    { label: "Requests", icon: Wrench },
    { label: "Notices", icon: Bell, count: "2" },
  ],
};

function Sidebar({ role, roleLabel, activeNav, onNavigate, mobileOpen, onClose }) {
  const navItems = navigationByRole[role];
  return (
    <aside className={`sidebar ${mobileOpen ? "sidebar--open" : ""}`} aria-label="Main navigation">
      <div className="sidebar-brand">
        <div className="brand-mark"><Building2 size={19} strokeWidth={2.4} /></div>
        <span>PG<span>Pilot</span></span>
        <button className="sidebar-close icon-button" onClick={onClose} aria-label="Close navigation"><X size={20} /></button>
      </div>
      <div className="sidebar-workspace">
        <div className="workspace-avatar">{role === "tenant" ? "A" : role === "pgmanager" ? "M" : role === "superadmin" ? "P" : "R"}</div>
        <div className="workspace-copy"><strong>{role === "tenant" ? "Maple House" : role === "pgmanager" ? "Maple House" : role === "superadmin" ? "PGPilot Network" : "Your portfolio"}</strong><span>{roleLabel} account</span></div>
        <span className="workspace-chevron" aria-hidden="true">⌄</span>
      </div>
      <div className="sidebar-section-label">WORKSPACE</div>
      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button className={`sidebar-link ${activeNav === item.label ? "sidebar-link--active" : ""}`} key={item.label} onClick={() => onNavigate(item.label)}>
              <Icon size={18} strokeWidth={1.8} /><span>{item.label}</span>{item.count && <span className="nav-count">{item.count}</span>}
            </button>
          );
        })}
      </nav>
      <div className="sidebar-spacer" />
      <div className="sidebar-help">
        <div className="help-mark"><LifeBuoy size={17} /></div>
        <div><strong>Need a hand?</strong><span>We’re here to help.</span></div>
        <button aria-label="Open help center" onClick={() => window.dispatchEvent(new CustomEvent("pgpilot:toast", { detail: "Opening the help center" }))}><CircleHelp size={17} /></button>
      </div>
      <div className="sidebar-bottom">
        <button className="sidebar-link" onClick={() => window.dispatchEvent(new CustomEvent("pgpilot:toast", { detail: "Opening settings" }))}><Settings size={18} /><span>Settings</span></button>
        <button className="sidebar-link" onClick={() => window.dispatchEvent(new CustomEvent("pgpilot:toast", { detail: "You’re already securely signed in" }))}><LogOut size={18} /><span>Sign out</span></button>
      </div>
      <div className="sidebar-version"><ShieldCheck size={14} /> Your data is secure</div>
    </aside>
  );
}

export default Sidebar;
