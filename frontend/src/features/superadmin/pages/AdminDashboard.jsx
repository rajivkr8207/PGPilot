import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  ArrowRight,
  BedDouble,
  Building2,
  Plus,
  UserCheck,
  UserCog,
  Users,
} from 'lucide-react';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import Badge from '../../../components/ui/Badge.jsx';
import Card from '../../../components/ui/Card.jsx';
import CreateOwnerModal from '../components/CreateOwnerModal.jsx';
import SuperAdminLayout from '../components/SuperAdminLayout.jsx';
import { useSuperAdmin } from '../hooks/useSuperAdmin.js';

export default function AdminDashboard() {
  const { overview, loading, actionLoading, error, loadOverview, addOwner } = useSuperAdmin();
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const { stats, recentOwners, recentPgs, recentTenants } = overview;

  const kpiCards = [
    {
      label: 'PG Owners',
      value: stats.totalOwners,
      icon: UserCheck,
      to: '/superadmin/owners',
    },
    {
      label: 'Registered PGs',
      value: stats.totalPgs,
      icon: Building2,
      to: '/superadmin/owners',
    },
    {
      label: 'PG Managers',
      value: stats.totalManagers,
      icon: UserCog,
      to: '/superadmin/managers',
    },
    {
      label: 'Total Tenants',
      value: stats.totalTenants,
      icon: Users,
      to: '/superadmin/tenants',
    },
    {
      label: 'Total Rooms',
      value: stats.totalRooms,
      icon: BedDouble,
      to: '/superadmin/owners',
    },
  ];

  const handleCreateOwner = async (payload) => {
    await addOwner(payload);
    await loadOverview();
  };

  return (
    <SuperAdminLayout
      title="Platform Overview"
      subtitle="Monitor PG owners, registered PGs, managers, and active tenants across the platform."
      actions={
        <Button
          onClick={() => setCreateOpen(true)}
          className="bg-gradient-to-r from-orange-500 to-amber-500 text-white hover:brightness-110"
        >
          <Plus className="h-4 w-4" />
          Add PG Owner
        </Button>
      }
    >
      {error && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400"
        >
          {error}
        </div>
      )}

      {loading ? (
        <Loader className="py-16" label="Loading platform overview..." />
      ) : (
        <div className="space-y-6">
          {/* KPI Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {kpiCards.map((card) => {
              const Icon = card.icon;
              return (
                <Link key={card.label} to={card.to} className="group block">
                  <Card className="p-5 transition-colors group-hover:border-orange-500/40">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium tracking-wide text-[var(--text-secondary)] uppercase">
                        {card.label}
                      </span>
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 dark:text-amber-400">
                        <Icon className="h-4 w-4" />
                      </span>
                    </div>
                    <p className="mt-3 text-2xl font-bold text-main">{card.value}</p>
                  </Card>
                </Link>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Recent PGs */}
            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-main">Registered PGs</h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Latest PGs created by owners
                  </p>
                </div>
                <Link
                  to="/superadmin/owners"
                  className="inline-flex items-center gap-1 text-xs font-medium text-orange-600 hover:underline dark:text-amber-400"
                >
                  View Owners <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {recentPgs.length === 0 ? (
                <p className="py-8 text-center text-sm text-[var(--text-secondary)]">
                  No PGs registered yet.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {recentPgs.map((pg) => (
                    <div key={pg._id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-main">
                            {pg.name}
                          </span>
                          {pg.pgCode && (
                            <span className="rounded bg-surface-soft px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
                              {pg.pgCode}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                          {pg.address?.city || '—'} &middot; Owner: {pg.ownerId?.name || '—'}
                        </p>
                      </div>
                      <Badge tone={pg.isActive ? 'success' : 'neutral'}>
                        {pg.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Recent Owners */}
            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-main">Recent PG Owners</h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Latest owner accounts created
                  </p>
                </div>
                <Link
                  to="/superadmin/owners"
                  className="inline-flex items-center gap-1 text-xs font-medium text-orange-600 hover:underline dark:text-amber-400"
                >
                  Manage All <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {recentOwners.length === 0 ? (
                <p className="py-8 text-center text-sm text-[var(--text-secondary)]">
                  No PG owners added yet.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {recentOwners.map((owner) => (
                    <div key={owner._id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-main">{owner.name}</p>
                        <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                          @{owner.username} &middot; {owner.phone || owner.email || '—'}
                        </p>
                      </div>
                      <Badge tone={owner.isBlocked ? 'danger' : owner.isActive ? 'success' : 'neutral'}>
                        {owner.isBlocked ? 'Blocked' : owner.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Recent Tenants */}
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-main">Recent Tenants</h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Latest tenant check-ins across all PGs
                </p>
              </div>
              <Link
                to="/superadmin/tenants"
                className="inline-flex items-center gap-1 text-xs font-medium text-orange-600 hover:underline dark:text-amber-400"
              >
                View Tenants <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {recentTenants.length === 0 ? (
              <p className="py-8 text-center text-sm text-[var(--text-secondary)]">
                No tenants checked in yet.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {recentTenants.map((tenant) => (
                  <div key={tenant._id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-main">
                        {tenant.userId?.name || 'Tenant'}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                        {tenant.pgId?.name || 'PG'} ({tenant.pgId?.pgCode || '—'}) &middot; Room{' '}
                        {tenant.roomId?.roomNumber || '—'} / Bed {tenant.bedId?.bedNumber || '—'}
                      </p>
                    </div>
                    <Badge
                      tone={
                        tenant.status === 'active'
                          ? 'success'
                          : tenant.status === 'notice_period'
                            ? 'warning'
                            : 'neutral'
                      }
                    >
                      {tenant.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      <CreateOwnerModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreateOwner}
        loading={actionLoading}
      />
    </SuperAdminLayout>
  );
}
