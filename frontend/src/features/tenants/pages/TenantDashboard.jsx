import { Link } from 'react-router';
import {
  ArrowRight,
  BedDouble,
  CalendarDays,
  CreditCard,
  MessageSquareWarning,
  UtensilsCrossed,
} from 'lucide-react';
import Badge from '../../../components/ui/Badge.jsx';
import Card from '../../../components/ui/Card.jsx';
import TenantPortalLayout from '../components/TenantPortalLayout.jsx';
import { useTenantPortal } from '../hooks/useTenantPortal.js';
import { formatCurrency, formatDate, titleCase } from '../utils/tenantFormat.js';

const outstanding = (record, amountField) =>
  record.status !== 'paid' && record.status !== 'cancelled'
    ? Math.max(0, Number(record[amountField] || 0) - Number(record.paidAmount || 0))
    : 0;

export default function TenantDashboard() {
  const { myProfile, rents, bills, portalComplaints, menus } = useTenantPortal();
  const profile = myProfile || {};
  const pendingTotal =
    rents.reduce((total, rent) => total + outstanding(rent, 'rentAmount'), 0) +
    bills.reduce((total, bill) => total + outstanding(bill, 'totalAmount'), 0);
  const openComplaints = portalComplaints.filter(
    (complaint) => ['open', 'in_progress'].includes(complaint.status),
  ).length;
  const currentMenuDay = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
  const todaysMenu = menus.find((menu) => menu.day === currentMenuDay);
  const fullName = profile.userId?.name || 'there';
  const roomNumber = profile.roomId?.roomNumber || '—';
  const bedNumber = profile.bedId?.bedNumber || '—';

  const stats = [
    { label: 'Monthly rent', value: formatCurrency(profile.monthlyRent), icon: CreditCard, to: '/tenant/billing' },
    { label: 'Outstanding balance', value: formatCurrency(pendingTotal), icon: CreditCard, to: '/tenant/billing' },
    { label: 'Open requests', value: openComplaints, icon: MessageSquareWarning, to: '/tenant/complaints' },
    {
      label: 'Stay status',
      value: titleCase(profile.status),
      icon: BedDouble,
      to: '/tenant/stay',
    },
  ];

  return (
    <TenantPortalLayout
      title={`Welcome, ${fullName.split(' ')[0]}`}
      subtitle="Your stay, payments, requests, and everyday essentials in one place."
    >
      <div className="space-y-6">
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-orange-950 px-6 py-7 text-white shadow-soft sm:px-8">
          <div className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full bg-orange-500/20 blur-3xl" />
          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="text-sm font-medium text-orange-200">Your home</p>
              <h2 className="mt-1 text-2xl font-bold sm:text-3xl">{profile.pgId?.name || 'Your PG'}</h2>
              <p className="mt-2 text-sm text-slate-300">
                Room {roomNumber} <span className="mx-1 text-slate-500">/</span> Bed {bedNumber}
                {profile.pgId?.address?.city ? ` · ${profile.pgId.address.city}` : ''}
              </p>
            </div>
            <Link
              to="/tenant/stay"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/15"
            >
              View stay details <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="relative mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/10 pt-4 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 text-orange-300" />
              Staying since {formatDate(profile.checkInDate)}
            </span>
            {profile.expectedCheckOutDate && (
              <span>Expected checkout {formatDate(profile.expectedCheckOutDate)}</span>
            )}
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.label} to={item.to} className="group block">
                <Card className="h-full p-5 transition-colors group-hover:border-orange-500/40">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-medium uppercase tracking-wide text-[var(--text-secondary)]">
                      {item.label}
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/10 text-orange-600 dark:text-amber-400">
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-3 text-xl font-bold text-main">{item.value}</p>
                </Card>
              </Link>
            );
          })}
        </section>

        <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-main">Recent payments due</h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">Rent and electricity bills</p>
              </div>
              <Link
                to="/tenant/billing"
                className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline dark:text-amber-400"
              >
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {pendingTotal === 0 ? (
              <p className="py-7 text-center text-sm text-[var(--text-secondary)]">
                You&apos;re all caught up. No outstanding balance.
              </p>
            ) : (
              <div className="space-y-2">
                {[...rents.map((rent) => ({ ...rent, kind: 'Rent', total: 'rentAmount' })),
                  ...bills.map((bill) => ({ ...bill, kind: 'Electricity', total: 'totalAmount' }))]
                  .filter((record) => outstanding(record, record.total) > 0)
                  .sort((a, b) => new Date(a.dueDate || 0) - new Date(b.dueDate || 0))
                  .slice(0, 3)
                  .map((record) => (
                    <div
                      key={`${record.kind}-${record._id}`}
                      className="flex items-center justify-between gap-3 rounded-xl bg-surface-soft/70 px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-main">{record.kind} bill</p>
                        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                          Due {formatDate(record.dueDate)}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-main">
                        {formatCurrency(outstanding(record, record.total))}
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-main">Today&apos;s food menu</h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {titleCase(currentMenuDay)}
                </p>
              </div>
              <Link
                to="/tenant/food-menu"
                className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline dark:text-amber-400"
              >
                Weekly menu <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {!todaysMenu ? (
              <div className="flex items-center gap-3 rounded-xl bg-surface-soft/70 p-4">
                <UtensilsCrossed className="h-5 w-5 shrink-0 text-[var(--text-muted)]" />
                <p className="text-sm text-[var(--text-secondary)]">No menu has been posted for today.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {['breakfast', 'lunch', 'snacks', 'dinner'].map((meal) => (
                  <div key={meal} className="rounded-xl bg-surface-soft/70 p-3">
                    <p className="text-xs font-semibold capitalize text-main">{meal}</p>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {todaysMenu.meals?.[meal]?.items?.join(', ') || 'Menu not posted'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </section>

        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-main">Your requests</h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Track maintenance and other complaints
              </p>
            </div>
            <Link
              to="/tenant/complaints"
              className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline dark:text-amber-400"
            >
              Open requests <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {portalComplaints.length === 0 ? (
            <p className="py-5 text-center text-sm text-[var(--text-secondary)]">
              No requests yet. You can report an issue whenever you need help.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {portalComplaints.slice(0, 3).map((complaint) => (
                <div key={complaint._id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-main">{complaint.title}</p>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {titleCase(complaint.category)} · {formatDate(complaint.createdAt)}
                    </p>
                  </div>
                  <Badge
                    tone={
                      complaint.status === 'resolved'
                        ? 'success'
                        : complaint.status === 'rejected'
                          ? 'danger'
                          : 'warning'
                    }
                  >
                    {titleCase(complaint.status)}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </TenantPortalLayout>
  );
}
