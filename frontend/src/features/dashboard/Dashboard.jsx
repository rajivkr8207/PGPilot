import { lazy, Suspense, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BedDouble,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  CircleHelp,
  ClipboardCheck,
  Clock3,
  CreditCard,
  DoorOpen,
  Download,
  KeyRound,
  MoreHorizontal,
  Plus,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";
import { ROLE_LABELS, ROLES } from "../../constants/roles.js";
import Sidebar from "../../components/layout/Sidebar.jsx";
import Topbar from "../../components/layout/Topbar.jsx";
import { logout } from "../auth/authThunk.js";
import "./Dashboard.css";

const RevenueChart = lazy(() => import("./RevenueChart.jsx"));

const ROLES_ORDERED = [
  ROLES.SUPER_ADMIN,
  ROLES.PG_OWNER,
  ROLES.PG_MANAGER,
  ROLES.TENANT,
];

const dashboardData = {
  [ROLES.SUPER_ADMIN]: {
    title: "Platform overview",
    description: "Here’s what’s happening across your PG network today.",
    greeting: "Good morning, Rajiv",
    stats: [
      { label: "Total properties", value: "248", change: "+12.8%", icon: Building2, tone: "blue", note: "vs. last month" },
      { label: "Active tenants", value: "3,842", change: "+8.2%", icon: Users, tone: "violet", note: "vs. last month" },
      { label: "Platform revenue", value: "₹28.4L", change: "+14.6%", icon: Wallet, tone: "green", note: "vs. last month" },
      { label: "Open support tickets", value: "18", change: "3 urgent", icon: CircleHelp, tone: "amber", note: "needs attention" },
    ],
    chartTitle: "Platform growth",
    chartCaption: "Revenue collected across all properties",
    chart: [
      { month: "Jun", revenue: 15 }, { month: "Jul", revenue: 18 }, { month: "Aug", revenue: 16 },
      { month: "Sep", revenue: 23 }, { month: "Oct", revenue: 21 }, { month: "Nov", revenue: 28 },
      { month: "Dec", revenue: 32 },
    ],
  },
  [ROLES.PG_OWNER]: {
    title: "Owner dashboard",
    description: "A clear view of your properties, income and occupancy.",
    greeting: "Good morning, Rajiv",
    stats: [
      { label: "Monthly revenue", value: "₹8,42,500", change: "+12.4%", icon: Wallet, tone: "green", note: "vs. last month" },
      { label: "Occupancy rate", value: "92.4%", change: "+4.2%", icon: BedDouble, tone: "blue", note: "across 3 properties" },
      { label: "Rent collected", value: "₹7,18,000", change: "85.3%", icon: CreditCard, tone: "violet", note: "of total due" },
      { label: "Pending payments", value: "₹1,24,500", change: "8 tenants", icon: Clock3, tone: "amber", note: "follow up this week" },
    ],
    chartTitle: "Revenue overview",
    chartCaption: "Monthly income across your properties",
    chart: [
      { month: "Jun", revenue: 5.2 }, { month: "Jul", revenue: 6.1 }, { month: "Aug", revenue: 5.8 },
      { month: "Sep", revenue: 7.4 }, { month: "Oct", revenue: 6.8 }, { month: "Nov", revenue: 8.1 },
      { month: "Dec", revenue: 8.4 },
    ],
  },
  [ROLES.PG_MANAGER]: {
    title: "Operations overview",
    description: "Your properties are looking good. Here’s the latest.",
    greeting: "Good morning, Ananya",
    stats: [
      { label: "Current residents", value: "126", change: "of 138 beds", icon: Users, tone: "blue", note: "across 2 properties" },
      { label: "Rent collected", value: "₹6,24,000", change: "94.2%", icon: Wallet, tone: "green", note: "this month" },
      { label: "Open maintenance", value: "7", change: "2 urgent", icon: Wrench, tone: "amber", note: "across properties" },
      { label: "Move-ins this week", value: "4", change: "Next: today", icon: DoorOpen, tone: "violet", note: "room 204, Maple House" },
    ],
    chartTitle: "Weekly activity",
    chartCaption: "Move-ins and move-outs this week",
    chart: [
      { month: "Mon", revenue: 7 }, { month: "Tue", revenue: 11 }, { month: "Wed", revenue: 8 },
      { month: "Thu", revenue: 14 }, { month: "Fri", revenue: 10 }, { month: "Sat", revenue: 16 },
      { month: "Sun", revenue: 12 },
    ],
  },
  [ROLES.TENANT]: {
    title: "Your home, at a glance",
    description: "Everything you need for a comfortable stay.",
    greeting: "Hello, Aditi",
    stats: [
      { label: "Next rent due", value: "₹12,500", change: "Dec 5, 2026", icon: CreditCard, tone: "blue", note: "in 2 days" },
      { label: "Room", value: "B-204", change: "Maple House", icon: KeyRound, tone: "violet", note: "2nd floor · twin sharing" },
      { label: "Stay since", value: "Aug 2025", change: "4 months", icon: CalendarDays, tone: "green", note: "welcome home" },
      { label: "Requests", value: "1 open", change: "Being handled", icon: Wrench, tone: "amber", note: "bathroom tap · #MT-248" },
    ],
    chartTitle: "Your payments",
    chartCaption: "Rent payments over the last six months",
    chart: [
      { month: "Jul", revenue: 12.5 }, { month: "Aug", revenue: 12.5 }, { month: "Sep", revenue: 12.5 },
      { month: "Oct", revenue: 12.5 }, { month: "Nov", revenue: 12.5 }, { month: "Dec", revenue: 12.5 },
    ],
  },
};

const recentPayments = [
  { initials: "AK", name: "Aarav Kumar", property: "Maple House · Room 204", date: "Today, 9:41 AM", amount: "₹12,500", status: "Paid", tone: "success" },
  { initials: "MS", name: "Meera Shah", property: "Palm Residency · Room 106", date: "Today, 8:16 AM", amount: "₹14,000", status: "Paid", tone: "success" },
  { initials: "RV", name: "Rohan Verma", property: "Maple House · Room 312", date: "Yesterday", amount: "₹11,000", status: "Pending", tone: "warning" },
  { initials: "SI", name: "Sana Iqbal", property: "Cedar Living · Room 018", date: "Yesterday", amount: "₹13,500", status: "Overdue", tone: "danger" },
];

const activityItems = [
  { icon: Check, tone: "green", title: "Rent payment received", detail: "Aarav Kumar · Maple House", time: "12 min ago" },
  { icon: DoorOpen, tone: "blue", title: "New move-in scheduled", detail: "Priya Nair · Room 208", time: "1 hour ago" },
  { icon: Wrench, tone: "amber", title: "Maintenance request updated", detail: "Bathroom tap · Room 204", time: "2 hours ago" },
];

function StatCard({ stat }) {
  const Icon = stat.icon;
  const down = stat.change.startsWith("-");
  return (
    <article className="stat-card rounded-xl border border-border bg-surface shadow-soft">
      <div className={`stat-icon stat-icon--${stat.tone}`}><Icon size={19} strokeWidth={1.8} /></div>
      <p className="stat-label">{stat.label}</p>
      <div className="stat-value">{stat.value}</div>
      <div className="stat-footer">
        <span className={`stat-change ${down ? "stat-change--down" : ""}`}>
          {down ? <ArrowDownRight size={14} /> : <ArrowUpRight size={14} />}
          {stat.change}
        </span>
        <span className="stat-note">{stat.note}</span>
      </div>
    </article>
  );
}

function DashboardContent({ role, data, onAction }) {
  const isTenant = role === ROLES.TENANT;
  const isManager = role === ROLES.PG_MANAGER;

  return (
    <>
      {isTenant && (
        <section className="welcome-banner" aria-label="Your current accommodation">
          <div className="welcome-banner__icon"><Building2 size={22} /></div>
          <div className="welcome-banner__copy">
            <span className="eyebrow">YOUR CURRENT HOME</span>
            <strong>Maple House <span>·</span> Room B-204</strong>
            <small>12 Green Park Road, Bengaluru</small>
          </div>
          <button className="icon-button banner-link" onClick={() => onAction("Showing your stay details")} aria-label="View stay details"><ArrowRight size={19} /></button>
        </section>
      )}

      <section className="stats-grid" aria-label="Key metrics">
        {data.stats.map((stat) => <StatCard key={stat.label} stat={stat} />)}
      </section>

      {isManager && (
        <section className="quick-actions card rounded-xl border border-border bg-surface shadow-soft">
          <div className="section-heading">
            <div>
              <h2>Quick actions</h2>
              <p>Common tasks, right at your fingertips.</p>
            </div>
          </div>
          <div className="quick-action-grid">
            <button className="quick-action" onClick={() => onAction("Opening the add-resident form")}><span className="quick-action__icon quick-action__icon--blue"><Users size={19} /></span><span>Add resident</span><ArrowRight size={16} /></button>
            <button className="quick-action" onClick={() => onAction("Opening the maintenance request form")}><span className="quick-action__icon quick-action__icon--amber"><Wrench size={19} /></span><span>Log maintenance</span><ArrowRight size={16} /></button>
            <button className="quick-action" onClick={() => onAction("Opening today's check-ins")}><span className="quick-action__icon quick-action__icon--violet"><ClipboardCheck size={19} /></span><span>Manage check-ins</span><ArrowRight size={16} /></button>
          </div>
        </section>
      )}

      {isTenant && (
        <section className="tenant-action-grid" aria-label="Tenant actions">
          <button onClick={() => onAction("Opening your rent payment options")}><span className="tenant-action__icon tenant-action__icon--blue"><CreditCard size={21} /></span><strong>Pay rent</strong><small>Due Dec 5</small></button>
          <button onClick={() => onAction("Opening a maintenance request")}><span className="tenant-action__icon tenant-action__icon--amber"><Wrench size={21} /></span><strong>Get help</strong><small>Request service</small></button>
          <button onClick={() => onAction("Opening your visitor pass")}><span className="tenant-action__icon tenant-action__icon--violet"><KeyRound size={21} /></span><strong>Visitor pass</strong><small>Invite a guest</small></button>
        </section>
      )}

      <section className="dashboard-grid">
        <article className="card chart-card rounded-xl border border-border bg-surface shadow-soft">
          <div className="section-heading section-heading--chart">
            <div>
              <h2>{data.chartTitle}</h2>
              <p>{data.chartCaption}</p>
            </div>
            <button className="select-button" onClick={() => onAction("Showing the last 7 months")}><CalendarDays size={15} /> Last 7 months <ChevronDown size={14} /></button>
          </div>
          <Suspense fallback={<div className="chart-wrap chart-loading">Loading chart…</div>}>
            <RevenueChart role={role} data={data} />
          </Suspense>
          <div className="chart-legend">
            <span className="legend-dot" />
            <span>{role === ROLES.TENANT ? "Rent paid" : isManager ? "Move-ins" : "Revenue collected"}</span>
            <span className="legend-period">Jun — Dec 2026</span>
          </div>
        </article>

        <article className="card activity-card rounded-xl border border-border bg-surface shadow-soft">
          <div className="section-heading">
            <div><h2>{isTenant ? "Recent updates" : "Recent activity"}</h2><p>{isTenant ? "Updates from your property" : "The latest from your properties"}</p></div>
            <button className="icon-button subtle-button" aria-label="More activity options" onClick={() => onAction("More activity options")}><MoreHorizontal size={19} /></button>
          </div>
          <div className="activity-list">
            {activityItems.map((item) => {
              const Icon = item.icon;
              return (
                <div className="activity-item" key={item.title}>
                  <span className={`activity-icon activity-icon--${item.tone}`}><Icon size={16} /></span>
                  <div className="activity-copy"><strong>{isTenant && item.title === "Rent payment received" ? "Rent payment due soon" : item.title}</strong><span>{isTenant && item.title === "Rent payment received" ? "Your December rent is due on Dec 5" : item.detail}</span></div>
                  <time>{item.time}</time>
                </div>
              );
            })}
          </div>
          <button className="text-link" onClick={() => onAction("Opening all activity")}>View all activity <ArrowRight size={15} /></button>
        </article>
      </section>

      {!isTenant && (
        <section className="card payments-card rounded-xl border border-border bg-surface shadow-soft">
          <div className="section-heading section-heading--payments">
            <div><h2>{role === ROLES.SUPER_ADMIN ? "Latest transactions" : "Recent rent payments"}</h2><p>A quick look at the latest payment activity.</p></div>
            <button className="text-link" onClick={() => onAction("Opening all payments")}>View all <ArrowRight size={15} /></button>
          </div>
          <div className="table-scroll">
            <table>
              <thead><tr><th>Tenant</th><th>Property</th><th>Date</th><th>Amount</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {recentPayments.map((payment) => (
                  <tr key={payment.name}>
                    <td><div className="tenant-cell"><span className="avatar">{payment.initials}</span><strong>{payment.name}</strong></div></td>
                    <td>{payment.property}</td><td>{payment.date}</td><td className="amount-cell">{payment.amount}</td>
                    <td><span className={`status-badge status-badge--${payment.tone}`}><span />{payment.status}</span></td>
                    <td><button className="icon-button row-menu" aria-label={`More options for ${payment.name}`} onClick={() => onAction(`Opening ${payment.name}'s payment details`)}><MoreHorizontal size={18} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className="mobile-table-link text-link" onClick={() => onAction("Opening all payments")}>View all payments <ArrowRight size={15} /></button>
        </section>
      )}

      {isTenant && (
        <section className="card tenant-rent-card rounded-xl border border-border bg-surface shadow-soft">
          <div className="section-heading">
            <div><h2>December rent</h2><p>Keep your payments on track.</p></div>
            <span className="status-badge status-badge--warning"><span />Due soon</span>
          </div>
          <div className="rent-summary"><strong>₹12,500</strong><span>Due December 5, 2026</span></div>
          <button className="button-primary rent-pay-button" onClick={() => onAction("Opening your rent payment options")}>Pay rent <ArrowRight size={17} /></button>
          <div className="secure-note"><ShieldCheck size={15} /> Secure payments, always</div>
        </section>
      )}
    </>
  );
}

function Dashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [role, setRole] = useState(ROLES.PG_OWNER);
  const [activeNav, setActiveNav] = useState("Overview");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const data = useMemo(() => dashboardData[role], [role]);
  const onAction = (message) => window.dispatchEvent(new CustomEvent("pgpilot:toast", { detail: message }));
  const signOut = async () => {
    try {
      await dispatch(logout()).unwrap();
      navigate("/login", { replace: true });
    } catch (error) {
      window.dispatchEvent(new CustomEvent("pgpilot:toast", {
        detail: `Unable to sign out: ${error || "Please try again."}`,
      }));
    }
  };

  const selectRole = (nextRole) => {
    setRole(nextRole);
    setActiveNav("Overview");
    setMobileNavOpen(false);
  };

  const label = ROLE_LABELS[role] === "PGOwner" ? "PG Owner" : ROLE_LABELS[role] === "PGManager" ? "PG Manager" : ROLE_LABELS[role] === "Superadmin" ? "Super Admin" : "Tenant";

  return (
    <div className={`app-shell min-h-screen bg-page text-main ${role === ROLES.TENANT ? "app-shell--tenant" : ""}`}>
      <Sidebar
        role={role}
        roleLabel={label}
        activeNav={activeNav}
        onNavigate={(item) => { setActiveNav(item); setMobileNavOpen(false); }}
        mobileOpen={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        onSignOut={signOut}
      />
      {mobileNavOpen && <button className="drawer-backdrop" onClick={() => setMobileNavOpen(false)} aria-label="Close navigation" />}
      <div className="workspace">
        <Topbar
          role={role}
          roles={ROLES_ORDERED}
          roleLabel={label}
          onRoleChange={selectRole}
          onMenuClick={() => setMobileNavOpen(true)}
          onAction={onAction}
        />
        <main className="main-content mx-auto w-full max-w-[1500px]">
          <div className="page-heading">
            <div>
              <div className="greeting">{data.greeting} <span className="wave" aria-hidden="true">✦</span></div>
              <h1>{activeNav === "Overview" ? data.title : activeNav}</h1>
              <p>{activeNav === "Overview" ? data.description : `Stay on top of ${activeNav.toLowerCase()} across your properties.`}</p>
            </div>
            <div className="heading-actions">
              {role !== ROLES.TENANT && <button className="button-secondary inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-4" onClick={() => onAction("Preparing your dashboard report")}><Download size={16} /> Export report</button>}
              <button className="button-primary inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-4" onClick={() => onAction(role === ROLES.PG_MANAGER ? "Opening the add-resident form" : "Opening the create form")}><Plus size={17} /> {role === ROLES.PG_MANAGER ? "Add resident" : role === ROLES.TENANT ? "Get support" : "Add property"}</button>
            </div>
          </div>
          <DashboardContent role={role} data={data} onAction={onAction} />
          <footer className="app-footer"><span>© 2026 PGPilot</span><span>Made for better living <Sparkles size={13} /></span></footer>
        </main>
      </div>
      <nav className="tenant-bottom-nav" aria-label="Tenant navigation">
        {[
          { name: "Home", icon: Building2 },
          { name: "Payments", icon: CreditCard },
          { name: "Requests", icon: Wrench },
          { name: "Profile", icon: Users },
        ].map((item) => {
          const Icon = item.icon;
          return <button className={activeNav === item.name || (activeNav === "Overview" && item.name === "Home") ? "is-active" : ""} key={item.name} onClick={() => setActiveNav(item.name)}><Icon size={20} /><span>{item.name}</span></button>;
        })}
      </nav>
    </div>
  );
}

export default Dashboard;
