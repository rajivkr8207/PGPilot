import { Link, NavLink } from 'react-router';
import {
  Building2,
  LayoutDashboard,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  UserCheck,
  UserCog,
  Users,
} from 'lucide-react';
import Button from '../../../components/common/Button.jsx';
import { useAuth } from '../../auth/hooks/useAuth.js';
import { useTheme } from '../../../theme/useTheme.js';

const NAV_ITEMS = [
  { label: 'Overview', to: '/superadmin/dashboard', icon: LayoutDashboard },
  { label: 'PG Owners', to: '/superadmin/owners', icon: UserCheck },
  { label: 'PG Managers', to: '/superadmin/managers', icon: UserCog },
  { label: 'Tenants', to: '/superadmin/tenants', icon: Users },
];

export default function SuperAdminLayout({ title, subtitle, actions, children }) {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-page text-main transition-colors duration-200">
      <header className="sticky top-0 z-40 border-b border-border bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link
              to="/superadmin/dashboard"
              className="flex items-center gap-2.5 text-main"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500 to-amber-400 text-white shadow-sm shadow-orange-500/30">
                <Building2 className="h-4 w-4" />
              </span>
              <span className="text-base font-bold tracking-tight">PGPilot</span>
              <span className="hidden rounded-full bg-orange-500/10 px-2 py-0.5 text-[11px] font-semibold text-orange-600 sm:inline-flex dark:text-amber-400">
                Super Admin
              </span>
            </Link>

            <nav className="hidden items-center gap-1 md:flex" aria-label="Super Admin navigation">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-orange-500/10 text-orange-600 dark:text-amber-400'
                          : 'text-secondary hover:bg-surface-hover hover:text-main'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface-hover text-main transition-colors hover:border-primary/40"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              to="/profile"
              className="hidden items-center gap-2 rounded-lg border border-border bg-page px-3 py-1.5 text-xs font-medium text-main hover:border-primary/40 sm:inline-flex"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-orange-500 dark:text-amber-400" />
              <span>{user?.name || 'Admin'}</span>
            </Link>

            <Button variant="secondary" size="sm" onClick={logout}>
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </div>

        {/* Mobile Nav Strip */}
        <nav
          className="flex items-center gap-1 overflow-x-auto border-t border-border px-4 py-2 md:hidden"
          aria-label="Mobile Super Admin navigation"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                    isActive
                      ? 'bg-orange-500/10 text-orange-600 dark:text-amber-400'
                      : 'text-secondary'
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
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-main">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1 text-sm text-muted">{subtitle}</p>
            )}
          </div>
          {actions && <div className="flex items-center gap-2.5">{actions}</div>}
        </div>

        {children}
      </main>
    </div>
  );
}
