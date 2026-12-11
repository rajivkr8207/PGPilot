import { useEffect } from 'react';
import { Link } from 'react-router';
import {
  ArrowRight,
  BedDouble,
  Building2,
  CreditCard,
  MessageSquareWarning,
  Users,
} from 'lucide-react';
import Loader from '../../../components/common/Loader.jsx';
import Badge from '../../../components/ui/Badge.jsx';
import Card from '../../../components/ui/Card.jsx';
import OperationsLayout from '../../shared/components/OperationsLayout.jsx';
import { useOwner } from '../hooks/useOwner.js';

export default function OwnerDashboard() {
  const { overview, loading, error, loadOverview } = useOwner();

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const { stats, pgs, recentRooms, recentComplaints } = overview;

  const kpis = [
    { label: 'My PGs', value: stats.totalPgs, icon: Building2, to: '/owner/pgs' },
    { label: 'Total Rooms', value: stats.totalRooms, icon: BedDouble, to: '/owner/rooms' },
    {
      label: 'Vacant Bed Slots',
      value: `${stats.availableSlots} / ${stats.totalCapacity}`,
      icon: BedDouble,
      to: '/owner/rooms',
    },
    { label: 'Active Tenants', value: stats.activeTenants, icon: Users, to: '/owner/tenants' },
    { label: 'Pending Rents', value: stats.pendingRents, icon: CreditCard, to: '/owner/billing' },
    {
      label: 'Open Complaints',
      value: stats.openComplaints,
      icon: MessageSquareWarning,
      to: '/owner/complaints',
    },
  ];

  return (
    <OperationsLayout
      title="Owner Dashboard"
      subtitle="Overview of your PGs, room/bed occupancy, pending rents, and open complaints."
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
        <Loader className="py-16" label="Loading owner dashboard..." />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {kpis.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.label} to={item.to} className="group block">
                  <Card className="p-5 transition-colors group-hover:border-orange-500/40">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium tracking-wide text-[var(--text-secondary)] uppercase">
                        {item.label}
                      </span>
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 dark:text-amber-400">
                        <Icon className="h-4 w-4" />
                      </span>
                    </div>
                    <p className="mt-3 text-2xl font-bold text-main">{item.value}</p>
                  </Card>
                </Link>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Room Occupancy Preview */}
            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-main">Room Availability</h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Live bed slots across your rooms
                  </p>
                </div>
                <Link
                  to="/owner/rooms"
                  className="inline-flex items-center gap-1 text-xs font-medium text-orange-600 hover:underline dark:text-amber-400"
                >
                  Open Seat Map <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {recentRooms.length === 0 ? (
                <p className="py-8 text-center text-sm text-[var(--text-secondary)]">
                  {pgs.length === 0
                    ? 'Create your first PG in My PGs to start adding rooms.'
                    : 'No rooms added yet.'}
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {recentRooms.map((room) => (
                    <div key={room._id} className="flex items-center justify-between gap-3 py-3">
                      <div>
                        <p className="text-sm font-semibold text-main">
                          Room {room.roomNumber}{' '}
                          <span className="text-xs font-normal text-[var(--text-secondary)]">
                            ({room.pgId?.name || 'PG'})
                          </span>
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {room.totalBeds} beds &middot; {room.occupiedCount}/{room.totalCapacity}{' '}
                          occupied
                        </p>
                      </div>
                      <Badge tone={room.hasVacancy ? 'success' : 'neutral'}>
                        {room.hasVacancy ? `${room.availableSlots} vacant` : 'Full'}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Recent Open Complaints */}
            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-main">Open Complaints</h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Issues submitted by tenants
                  </p>
                </div>
                <Link
                  to="/owner/complaints"
                  className="inline-flex items-center gap-1 text-xs font-medium text-orange-600 hover:underline dark:text-amber-400"
                >
                  Manage All <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {recentComplaints.length === 0 ? (
                <p className="py-8 text-center text-sm text-[var(--text-secondary)]">
                  No open complaints right now.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {recentComplaints.map((c) => (
                    <div key={c._id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-main">{c.title}</p>
                        <p className="truncate text-xs text-[var(--text-secondary)]">
                          Room {c.roomId?.roomNumber || '—'} &middot; {c.category}
                        </p>
                      </div>
                      <Badge tone={c.priority === 'urgent' || c.priority === 'high' ? 'danger' : 'warning'}>
                        {c.priority}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </OperationsLayout>
  );
}
