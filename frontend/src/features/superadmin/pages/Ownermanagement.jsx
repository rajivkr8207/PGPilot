import { useEffect, useState } from 'react';
import { Building2, MapPin, Phone, Plus, ShieldAlert, ShieldCheck } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '../../../components/common/Button.jsx';
import DataTable from '../../../components/common/DataTable.jsx';
import Loader from '../../../components/common/Loader.jsx';
import Pagination from '../../../components/common/Pagination.jsx';
import SearchInput from '../../../components/common/SearchInput.jsx';
import Badge from '../../../components/ui/Badge.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import useDebounce from '../../../hooks/useDebounce.js';
import CreateOwnerModal from '../components/CreateOwnerModal.jsx';
import SuperAdminLayout from '../components/SuperAdminLayout.jsx';
import { useSuperAdmin } from '../hooks/useSuperAdmin.js';

export default function Ownermanagement() {
  const {
    owners,
    ownersPagination,
    ownerPgs,
    loading,
    actionLoading,
    ownerPgsLoading,
    error,
    loadOwners,
    addOwner,
    updateAccountStatus,
    loadOwnerPgs,
    resetOwnerPgs,
  } = useSuperAdmin();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search.trim(), 500);
  const isSearchPending = search.trim() !== debouncedSearch;
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedOwner, setSelectedOwner] = useState(null);

  useEffect(() => {
    if (isSearchPending) return;
    loadOwners({ page, limit: 10, ...(debouncedSearch ? { search: debouncedSearch } : {}) });
  }, [loadOwners, page, debouncedSearch, isSearchPending]);

  const handleToggleBlock = async (owner) => {
    try {
      await updateAccountStatus(owner._id, { isBlocked: !owner.isBlocked });
      toast.success(owner.isBlocked ? 'Owner unblocked' : 'Owner blocked');
    } catch (errMessage) {
      toast.error(typeof errMessage === 'string' ? errMessage : 'Failed to update status');
    }
  };

  const handleToggleActive = async (owner) => {
    try {
      await updateAccountStatus(owner._id, { isActive: !owner.isActive });
      toast.success(owner.isActive ? 'Owner deactivated' : 'Owner activated');
    } catch (errMessage) {
      toast.error(typeof errMessage === 'string' ? errMessage : 'Failed to update status');
    }
  };

  const handleViewPgs = async (owner) => {
    setSelectedOwner(owner);
    await loadOwnerPgs(owner._id);
  };

  const handleApproveAnotherPg = async () => {
    const pgLimit = Number(selectedOwner?.pgLimit) || 1;
    if (pgLimit >= 100) {
      toast.error('The maximum approved PG limit is 100');
      return;
    }

    try {
      const updatedOwner = await updateAccountStatus(selectedOwner._id, { pgLimit: pgLimit + 1 });
      setSelectedOwner(updatedOwner);
      toast.success(`Approved up to ${updatedOwner.pgLimit} PGs for ${updatedOwner.name}`);
    } catch (errMessage) {
      toast.error(typeof errMessage === 'string' ? errMessage : 'Failed to approve another PG');
    }
  };

  const handleClosePgModal = () => {
    setSelectedOwner(null);
    resetOwnerPgs();
  };

  const columns = [
    {
      key: 'name',
      header: 'Owner',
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
      key: 'status',
      header: 'Status',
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
          <Button variant="secondary" size="sm" onClick={() => handleViewPgs(row)}>
            <Building2 className="h-3.5 w-3.5" />
            PG Details
          </Button>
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
      title="PG Owners"
      subtitle="Create PG Owner accounts, inspect their registered PGs, and manage account access."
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
          placeholder="Search owners by name, username, email, or phone..."
          className="w-full max-w-md"
        />
        <span className="text-xs text-[var(--text-secondary)]">
          Total Owners: <strong className="text-main">{ownersPagination.total}</strong>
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
        data={owners}
        rowKey="_id"
        loading={loading}
        emptyTitle="No PG Owners found"
        emptyDescription="Click 'Add PG Owner' to create the first PG Owner account."
      />

      <Pagination
        className="mt-5"
        page={ownersPagination.page}
        totalPages={ownersPagination.totalPages}
        onPageChange={setPage}
      />

      <CreateOwnerModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={addOwner}
        loading={actionLoading}
      />

      <Modal
        open={Boolean(selectedOwner)}
        onClose={handleClosePgModal}
        title={`${selectedOwner?.name || 'Owner'} — PG Details`}
        description="Review registered PGs and approve additional PG capacity"
        className="max-w-2xl"
      >
        {selectedOwner && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-soft/50 p-4">
            <p className="text-sm text-main">
              Approved PG limit: <strong>{selectedOwner.pgLimit || 1}</strong>
            </p>
            <Button
              variant="secondary"
              size="sm"
              disabled={actionLoading || (Number(selectedOwner.pgLimit) || 1) >= 100}
              onClick={handleApproveAnotherPg}
            >
              <Plus className="h-3.5 w-3.5" />
              Approve one more PG
            </Button>
          </div>
        )}
        {ownerPgsLoading ? (
          <Loader className="py-10" label="Loading owner PGs..." />
        ) : ownerPgs.length === 0 ? (
          <p className="py-8 text-center text-sm text-[var(--text-secondary)]">
            This owner has not created any PG details yet.
          </p>
        ) : (
          <div className="grid max-h-[60vh] gap-3 overflow-y-auto pr-1">
            {ownerPgs.map((pg) => (
              <div
                key={pg._id}
                className="rounded-xl border border-border bg-surface-soft/50 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-main">{pg.name}</h3>
                    {pg.pgCode && (
                      <span className="rounded bg-surface px-2 py-0.5 font-mono text-xs text-[var(--text-secondary)]">
                        {pg.pgCode}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone="primary">{pg.pgType}</Badge>
                    <Badge tone={pg.isActive ? 'success' : 'neutral'}>
                      {pg.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-4 text-xs text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {[pg.address?.area, pg.address?.city, pg.address?.state, pg.address?.pincode]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5" />
                    {pg.contactNumber}
                  </span>
                </div>

                {pg.description && (
                  <p className="mt-2 text-xs text-[var(--text-secondary)]">{pg.description}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </Modal>
    </SuperAdminLayout>
  );
}
