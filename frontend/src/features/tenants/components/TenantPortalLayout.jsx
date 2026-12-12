import { useEffect } from 'react';
import { Link, NavLink } from 'react-router';
import {
  BedDouble,
  Building2,
  CalendarDays,
  CreditCard,
  LayoutDashboard,
  LogOut,
  MessageSquareWarning,
  Moon,
  Sun,
  UtensilsCrossed,
} from 'lucide-react';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import { useAuth } from '../../auth/hooks/useAuth.js';
import { useTheme } from '../../../theme/useTheme.js';
import { useTenantPortal } from '../hooks/useTenantPortal.js';

const navigation = [
  { label: 'Overview', to: '/tenant/dashboard', icon: LayoutDashboard },
  { label: 'My stay', to: '/tenant/stay', icon: BedDouble },
  { label: 'Payments', to: '/tenant/billing', icon: CreditCard },
  { label: 'Requests', to: '/tenant/complaints', icon: MessageSquareWarning },
  { label: 'Food menu', to: '/tenant/food-menu', icon: UtensilsCrossed },
];

export default function TenantPortalLayout({ title, subtitle, children }) {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { myProfile, portalLoading, portalError, loadPortal } = useTenantPortal();

  useEffect(() => {
    loadPortal();
  }, [loadPortal]);

  const isInitialLoad = portalLoading && !myProfile;

  return (
    <div className="min-h-screen bg-page text-main">
      <header className="sticky top-0 z-40 border-b border-border bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/tenant/dashboard" className="flex shrink-0 items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-400 text-white shadow-sm shadow-orange-500/30">
              <Building2 className="h-5 w-5" />
            </span>
            <span className="text-base font-bold tracking-tight text-main">PGPilot</span>
            <span className="hidden rounded-full bg-orange-500/10 px-2 py-0.5 text-[11px] font-semibold text-orange-600 sm:inline-flex dark:text-amber-400">
              Resident
            </span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Tenant navigation">
            {navigation.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/tenant/dashboard'}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-orange-500/10 text-orange-600 dark:text-amber-400'
                        : 'text-[var(--text-secondary)] hover:bg-surface-soft hover:text-main'
                    }`
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface-soft text-[var(--text-secondary)] transition-colors hover:border-orange-500/40"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              to="/profile"
              className="hidden max-w-40 truncate text-sm font-medium text-main sm:block"
              title={user?.name}
            >
              {myProfile?.userId?.name || user?.name || 'Tenant'}
            </Link>
            <Button variant="secondary" size="sm" onClick={logout}>
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </div>
        <nav
          className="flex items-center gap-1 overflow-x-auto border-t border-border px-3 py-2 lg:hidden"
          aria-label="Mobile tenant navigation"
        >
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/tenant/dashboard'}
                className={({ isActive }) =>
                  `inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                    isActive
                      ? 'bg-orange-500/10 text-orange-600 dark:text-amber-400'
                      : 'text-[var(--text-secondary)]'
                  }`
                }
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="mb-6">
          <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-orange-600 dark:text-amber-400">
            <CalendarDays className="h-3.5 w-3.5" />
            Your resident portal
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-main">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-[var(--text-secondary)]">{subtitle}</p>}
        </div>

        {portalError && (
          <div
            role="alert"
            className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400"
          >
            <span>{portalError}</span>
            {!myProfile && (
              <Button variant="secondary" size="sm" onClick={() => loadPortal(true)}>
                Try again
              </Button>
            )}
          </div>
        )}

        {isInitialLoad ? (
          <Loader className="py-16" label="Loading your resident portal..." />
        ) : myProfile ? (
          children
        ) : (
          !portalLoading && (
            <section className="rounded-2xl border border-border bg-surface p-8 text-center shadow-soft">
              <h2 className="text-lg font-semibold text-main">Tenant profile unavailable</h2>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                Your account does not have an active tenant profile yet. Please contact your PG
                manager.
              </p>
            </section>
          )
        )}
      </main>
    </div>
  );
}
