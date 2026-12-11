import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import Button from '../../../components/common/Button.jsx';
import DataTable from '../../../components/common/DataTable.jsx';
import InputField from '../../../components/common/InputField.jsx';
import Pagination from '../../../components/common/Pagination.jsx';
import Badge from '../../../components/ui/Badge.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import OperationsLayout from '../../shared/components/OperationsLayout.jsx';
import { useComplaints } from '../hooks/useComplaints.js';

export default function ComplaintsPage() {
  const { complaints, pagination, loading, actionLoading, error, loadComplaints, editComplaint } =
    useComplaints();

  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  const { register, handleSubmit, reset } = useForm({
    defaultValues: { status: 'in_progress', resolutionNote: '' },
  });

  useEffect(() => {
    loadComplaints({ page, limit: 10, ...(statusFilter ? { status: statusFilter } : {}) });
  }, [loadComplaints, page, statusFilter]);

  const openModal = (complaint) => {
    setSelected(complaint);
    reset({
      status: complaint.status === 'open' ? 'in_progress' : complaint.status,
      resolutionNote: complaint.resolutionNote || '',
    });
  };

  const onUpdate = async (values) => {
    if (!selected) return;
    try {
      await editComplaint(selected._id, {
        status: values.status,
        ...(values.resolutionNote?.trim() ? { resolutionNote: values.resolutionNote.trim() } : {}),
      });
      toast.success('Complaint updated');
      setSelected(null);
    } catch (errMsg) {
      toast.error(typeof errMsg === 'string' ? errMsg : 'Failed to update complaint');
    }
  };

  const columns = [
    {
      key: 'title',
      header: 'Complaint',
      render: (row) => (
        <div>
          <p className="font-semibold text-main">{row.title}</p>
          <p className="line-clamp-1 text-xs text-[var(--text-secondary)]">{row.description}</p>
        </div>
      ),
    },
    {
      key: 'tenant',
      header: 'Tenant & Room',
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-main">{row.tenantId?.userId?.name || '—'}</p>
          <p className="text-[var(--text-secondary)]">Room {row.roomId?.roomNumber || '—'}</p>
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (row) => (
        <Badge tone={row.priority === 'urgent' || row.priority === 'high' ? 'danger' : 'warning'}>
          {row.priority}
        </Badge>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge
          tone={
            row.status === 'resolved'
              ? 'success'
              : row.status === 'rejected'
                ? 'danger'
                : row.status === 'in_progress'
                  ? 'primary'
                  : 'warning'
          }
        >
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Manage',
      render: (row) => (
        <Button variant="secondary" size="sm" onClick={() => openModal(row)}>
          Update
        </Button>
      ),
    },
  ];

  return (
    <OperationsLayout
      title="Complaints"
      subtitle="View and resolve tenant complaints. Both Owners and assigned Managers can manage these."
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="min-h-10 rounded-lg border border-border bg-surface px-3 text-sm text-main"
        >
          <option value="">All Statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="rejected">Rejected</option>
        </select>

        <span className="text-xs text-[var(--text-secondary)]">
          Total: <strong className="text-main">{pagination.total}</strong>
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
        data={complaints}
        rowKey="_id"
        loading={loading}
        emptyTitle="No complaints found"
      />

      <Pagination
        className="mt-5"
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={setPage}
      />

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title || 'Update Complaint'}
        description={selected?.description}
      >
        <form onSubmit={handleSubmit(onUpdate)} className="grid gap-4">
          <div className="grid gap-1.5">
            <label className="text-sm font-medium text-main" htmlFor="complaint-status">
              Status
            </label>
            <select
              id="complaint-status"
              className="min-h-11 rounded-lg border border-border bg-surface px-3 text-sm text-main"
              {...register('status')}
            >
              <option value="open">open</option>
              <option value="in_progress">in_progress</option>
              <option value="resolved">resolved</option>
              <option value="rejected">rejected</option>
            </select>
          </div>
          <InputField
            label="Resolution Note (required when resolving)"
            name="resolutionNote"
            placeholder="Fixed the wiring / replaced bulb..."
            {...register('resolutionNote')}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setSelected(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              loading={actionLoading}
              className="bg-gradient-to-r from-orange-500 to-amber-500 text-white"
            >
              Save
            </Button>
          </div>
        </form>
      </Modal>
    </OperationsLayout>
  );
}
