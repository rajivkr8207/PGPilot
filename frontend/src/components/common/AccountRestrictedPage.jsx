import { Link, Navigate } from 'react-router';
import { LogOut, ShieldAlert, User as UserIcon } from 'lucide-react';
import Button from './Button.jsx';
import Card from '../ui/Card.jsx';
import { useAuth } from '../../features/auth/hooks/useAuth.js';

export default function AccountRestrictedPage() {
  const { user, actionLoading, roleDashboardPath, logout } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.isActive && !user.isBlocked) {
    return <Navigate to={roleDashboardPath || '/profile'} replace />;
  }

  const isBlocked = Boolean(user.isBlocked);
  const title = isBlocked ? 'Account Blocked' : 'Account Deactivated';
  const description = isBlocked
    ? 'Your account has been blocked by the administrator. You cannot access dashboards or perform any actions.'
    : 'Your account is currently deactivated. You can only view your profile or log out until an administrator reactivates your account.';

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 text-slate-900 transition-colors duration-200 dark:bg-slate-950 dark:text-slate-50">
      <Card className="w-full max-w-md p-6 text-center sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10 text-red-600 dark:text-red-400">
          <ShieldAlert className="h-7 w-7" />
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-main">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">{description}</p>

        <div className="mt-5 rounded-xl border border-border bg-surface-soft/60 px-4 py-3 text-left text-xs">
          <p className="font-semibold text-main">{user.name}</p>
          <p className="mt-0.5 text-[var(--text-secondary)]">
            @{user.username} &middot; {user.phone || user.email || '—'}
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link to="/profile" className="flex-1">
            <Button variant="secondary" fullWidth>
              <UserIcon className="h-4 w-4" />
              View Profile
            </Button>
          </Link>

          <Button variant="danger" className="flex-1" loading={actionLoading} onClick={logout}>
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      </Card>
    </div>
  );
}
