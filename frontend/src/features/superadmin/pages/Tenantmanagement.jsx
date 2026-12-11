import { useEffect, useState } from 'react';
import { Eye } from 'lucide-react';
import Button from '../../../components/common/Button.jsx';
import DataTable from '../../../components/common/DataTable.jsx';
import Pagination from '../../../components/common/Pagination.jsx';
import Badge from '../../../components/ui/Badge.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import SuperAdminLayout from '../components/SuperAdminLayout.jsx';
import { useSuperAdmin } from '../hooks/useSuperAdmin.js';

const formatDate = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export default function Tenantmanagement() {
  const { tenants, tenantsPagination, allPgs, loading, error, loadTenants } = useSuperAdmin();

  const [pgId, setPgId] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [selectedTenant, setSelectedTenant] = useState(null);

  useEffect(() => {
    loadTenants({
      page,
      limit: 10,
      ...(pgId ? { pgId } : {}),
      ...(status ? { status } : {}),
    });
  }, [loadTenants, page, pgId, status]);

  const columns = [
    {
      key: 'tenant',
      header: 'Tenant',
      render: (row) => (
        <div>
          <p className="font-semibold text-main">{row.userId?.name || '—'}</p>
          <p className="text-xs text-[var(--text-secondary)]">
            {row.userId?.phone || row.userId?.email || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'pg',
      header: 'PG & Owner',
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-main">
            {row.pgId?.name || '—'}{' '}
            {row.pgId?.pgCode && (
              <span className="font-mono text-[var(--text-secondary)]">({row.pgId.pgCode})</span>
            )}
          </p>
          <p className="text-[var(--text-secondary)]">Owner: {row.ownerId?.name || '—'}</p>
        </div>
      ),
    },
    {
      key: 'stay',
      header: 'Room / Bed',
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-main">Room {row.roomId?.roomNumber || '—'}</p>
          <p className="text-[var(--text-secondary)]">Bed {row.bedId?.bedNumber || '—'}</p>
        </div>
      ),
    },
    {
      key: 'rent',
      header: 'Monthly Rent',
      render: (row) => <span className="font-semibold text-main">₹{row.monthlyRent ?? '—'}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge
          tone={
            row.status === 'active'
              ? 'success'
              : row.status === 'notice_period'
                ? 'warning'
                : 'neutral'
          }
        >
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Details',
      render: (row) => (
        <Button variant="secondary" size="sm" onClick={() => setSelectedTenant(row)}>
          <Eye className="h-3.5 w-3.5" />
          View
        </Button>
      ),
    },
  ];

  return (
    <SuperAdminLayout
      title="Tenants Directory"
      subtitle="View all tenants across registered PGs, their room/bed assignments, and stay status."
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={pgId}
            onChange={(e) => {
              setPgId(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by PG"
            className="min-h-10 rounded-lg border border-border bg-surface px-3 text-sm text-main focus:border-primary focus:outline-none"
          >
            <option value="">All PGs</option>
            {allPgs.map((pg) => (
              <option key={pg._id} value={pg._id}>
                {pg.name} ({pg.pgCode})
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by Status"
            className="min-h-10 rounded-lg border border-border bg-surface px-3 text-sm text-main focus:border-primary focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="notice_period">Notice Period</option>
            <option value="vacated">Vacated</option>
          </select>
        </div>

        <span className="text-xs text-[var(--text-secondary)]">
          Total Tenants: <strong className="text-main">{tenantsPagination.total}</strong>
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400"
        >
          {error}
        </div>
      )}

      <DataTable
        columns={columns}
        data={tenants}
        rowKey="_id"
        loading={loading}
        emptyTitle="No Tenants found"
        emptyDescription="Tenants checked in by PG owners or managers will appear here."
      />

      <Pagination
        className="mt-5"
        page={tenantsPagination.page}
        totalPages={tenantsPagination.totalPages}
        onPageChange={setPage}
      />

      <Modal
        open={Boolean(selectedTenant)}
        onClose={() => setSelectedTenant(null)}
        title={selectedTenant?.userId?.name || 'Tenant Details'}
        description={`PG: ${selectedTenant?.pgId?.name || '—'} (${selectedTenant?.pgId?.pgCode || '—'})`}
        className="max-w-xl"
      >
        {selectedTenant && (
          <div className="grid gap-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface-soft/50 p-4">
              <div>
                <p className="text-xs text-[var(--text-secondary)]">Phone</p>
                <p className="font-medium text-main">{selectedTenant.userId?.phone || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-secondary)]">Email</p>
                <p className="truncate font-medium text-main">
                  {selectedTenant.userId?.email || '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-secondary)]">Room / Bed</p>
                <p className="font-medium text-main">
                  Room {selectedTenant.roomId?.roomNumber || '—'} &middot; Bed{' '}
                  {selectedTenant.bedId?.bedNumber || '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-secondary)]">Monthly Rent</p>
                <p className="font-medium text-main">₹{selectedTenant.monthlyRent}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-secondary)]">Check-In Date</p>
                <p className="font-medium text-main">{formatDate(selectedTenant.checkInDate)}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-secondary)]">Expected Check-Out</p>
                <p className="font-medium text-main">
                  {formatDate(selectedTenant.expectedCheckOutDate)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-border p-4">
              <div>
                <p className="text-xs text-[var(--text-secondary)]">Father&apos;s Name</p>
                <p className="font-medium text-main">{selectedTenant.fatherName || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-secondary)]">Occupation</p>
                <p className="font-medium text-main">{selectedTenant.occupation || '—'}</p>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-[var(--text-secondary)]">Permanent Address</p>
                <p className="font-medium text-main">{selectedTenant.permanentAddress || '—'}</p>
              </div>
              {selectedTenant.emergencyContact?.name && (
                <div className="col-span-2">
                  <p className="text-xs text-[var(--text-secondary)]">Emergency Contact</p>
                  <p className="font-medium text-main">
                    {selectedTenant.emergencyContact.name} (
                    {selectedTenant.emergencyContact.relation || 'Contact'}) &middot;{' '}
                    {selectedTenant.emergencyContact.phone}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </SuperAdminLayout>
  );
}
