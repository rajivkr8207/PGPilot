import { useEffect, useMemo, useState } from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '../../../components/common/Button.jsx';
import DataTable from '../../../components/common/DataTable.jsx';
import Pagination from '../../../components/common/Pagination.jsx';
import SearchInput from '../../../components/common/SearchInput.jsx';
import Badge from '../../../components/ui/Badge.jsx';
import useDebounce from '../../../hooks/useDebounce.js';
import SuperAdminLayout from '../components/SuperAdminLayout.jsx';
import { useSuperAdmin } from '../hooks/useSuperAdmin.js';

export default function Managermanagement() {
  const {
    managers,
    managersPagination,
    managerAssignments,
    loading,
    actionLoading,
    error,
    loadManagers,
    updateAccountStatus,
  } = useSuperAdmin();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search.trim(), 500);
  const isSearchPending = search.trim() !== debouncedSearch;
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (isSearchPending) return;
    loadManagers({ page, limit: 10, ...(debouncedSearch ? { search: debouncedSearch } : {}) });
  }, [loadManagers, page, debouncedSearch, isSearchPending]);

  const assignmentsByManager = useMemo(() => {
    const map = new Map();
    for (const item of managerAssignments) {
      const managerId = item.managerId?._id || item.managerId;
      if (!managerId) continue;
      if (!map.has(managerId)) map.set(managerId, []);
      map.get(managerId).push(item);
    }
    return map;
  }, [managerAssignments]);

  const handleToggleBlock = async (manager) => {
    try {
      await updateAccountStatus(manager._id, { isBlocked: !manager.isBlocked });
      toast.success(manager.isBlocked ? 'Manager unblocked' : 'Manager blocked');
    } catch (errMessage) {
      toast.error(typeof errMessage === 'string' ? errMessage : 'Failed to update status');
    }
  };

  const handleToggleActive = async (manager) => {
    try {
      await updateAccountStatus(manager._id, { isActive: !manager.isActive });
      toast.success(manager.isActive ? 'Manager deactivated' : 'Manager activated');
    } catch (errMessage) {
      toast.error(typeof errMessage === 'string' ? errMessage : 'Failed to update status');
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Manager',
      render: (row) => (
        <div>
          <p className="font-semibold text-main">{row.name}</p>
          <p className="text-xs text-[var(--text-secondary)]">@{row.username}</p>
        </div>
      ),
    },
    {
      key: 'contact',
      header: 'Contact',
      render: (row) => (
        <div className="text-xs">
          <p className="text-main">{row.phone || '—'}</p>
          <p className="text-[var(--text-secondary)]">{row.email || '—'}</p>
        </div>
      ),
    },
    {
      key: 'assignments',
      header: 'Assigned To Owner',
      render: (row) => {
        const list = assignmentsByManager.get(row._id) || [];
        if (list.length === 0) {
          return <span className="text-xs text-[var(--text-muted)]">Not assigned</span>;
        }
        return (
          <div className="flex flex-col gap-1">
            {list.map((assignment) => (
              <div key={assignment._id} className="flex items-center gap-1.5 text-xs">
                <span className="font-medium text-main">
                  {assignment.assignedBy?.name || 'Owner'}
                </span>
                <Badge tone={assignment.status === 'active' ? 'success' : 'neutral'}>
                  {assignment.status}
                </Badge>
              </div>
            ))}
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Account Status',
      render: (row) => (
        <div className="flex flex-wrap gap-1.5">
          <Badge tone={row.isActive ? 'success' : 'neutral'}>
            {row.isActive ? 'Active' : 'Inactive'}
          </Badge>
          {row.isBlocked && <Badge tone="danger">Blocked</Badge>}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={actionLoading}
            onClick={() => handleToggleActive(row)}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {row.isActive ? 'Deactivate' : 'Activate'}
          </Button>
          <Button
            variant={row.isBlocked ? 'secondary' : 'danger'}
            size="sm"
            disabled={actionLoading}
            onClick={() => handleToggleBlock(row)}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            {row.isBlocked ? 'Unblock' : 'Block'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <SuperAdminLayout
      title="PG Managers"
      subtitle="View all PG Managers, their assigned owners, and manage account status."
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          onClear={() => {
            setSearch('');
            setPage(1);
          }}
          placeholder="Search managers by name, username, email, or phone..."
          className="w-full max-w-md"
        />
        <span className="text-xs text-[var(--text-secondary)]">
          Total Managers: <strong className="text-main">{managersPagination.total}</strong>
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
        data={managers}
        rowKey="_id"
        loading={loading}
        emptyTitle="No PG Managers found"
        emptyDescription="PG Owners can create and assign managers from their dashboard."
      />

      <Pagination
        className="mt-5"
        page={managersPagination.page}
        totalPages={managersPagination.totalPages}
        onPageChange={setPage}
      />
    </SuperAdminLayout>
  );
}
