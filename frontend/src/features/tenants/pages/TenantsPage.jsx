import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Plus } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '../../../components/common/Button.jsx';
import DataTable from '../../../components/common/DataTable.jsx';
import InputField from '../../../components/common/InputField.jsx';
import Pagination from '../../../components/common/Pagination.jsx';
import Badge from '../../../components/ui/Badge.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import OperationsLayout from '../../shared/components/OperationsLayout.jsx';
import { useTenants } from '../hooks/useTenants.js';

export default function TenantsPage() {
  const { tenants, pgs, rooms, pagination, loading, actionLoading, error, loadTenants, addTenant, editTenant } =
    useTenants();

  const [pgId, setPgId] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [checkInOpen, setCheckInOpen] = useState(false);

  const [selectedRoomId, setSelectedRoomId] = useState('');

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm({
    defaultValues: {
      name: '',
      username: '',
      phone: '',
      email: '',
      password: '',
      roomId: '',
      bedId: '',
      checkInDate: new Date().toISOString().split('T')[0],
      expectedCheckOutDate: '',
      monthlyRent: '',
      tenantCode: '',
      fatherName: '',
      occupation: '',
      permanentAddress: '',
      emergencyName: '',
      emergencyPhone: '',
      emergencyRelation: '',
      notes: '',
    },
  });

  const selectedRoom = rooms.find((r) => r._id === selectedRoomId);
  const availableBeds = (selectedRoom?.beds || []).filter(
    (b) => b.status === 'available' && (b.occupiedCount ?? 0) < (b.capacity ?? 2),
  );

  useEffect(() => {
    loadTenants({
      page,
      limit: 10,
      ...(pgId ? { pgId } : {}),
      ...(status ? { status } : {}),
    });
  }, [loadTenants, page, pgId, status]);

  const onCheckIn = async (values) => {
    const emergencyContact =
      values.emergencyName?.trim() || values.emergencyPhone?.trim() || values.emergencyRelation?.trim()
        ? {
            ...(values.emergencyName?.trim() ? { name: values.emergencyName.trim() } : {}),
            ...(values.emergencyPhone?.trim() ? { phone: values.emergencyPhone.trim() } : {}),
            ...(values.emergencyRelation?.trim() ? { relation: values.emergencyRelation.trim() } : {}),
          }
        : undefined;

    try {
      await addTenant({
        user: {
          name: values.name.trim(),
          username: values.username.trim().toLowerCase(),
          phone: values.phone.trim(),
          ...(values.email?.trim() ? { email: values.email.trim().toLowerCase() } : {}),
          password: values.password,
        },
        roomId: values.roomId,
        bedId: values.bedId,
        checkInDate: values.checkInDate,
        ...(values.expectedCheckOutDate ? { expectedCheckOutDate: values.expectedCheckOutDate } : {}),
        ...(values.monthlyRent ? { monthlyRent: Number(values.monthlyRent) } : {}),
        ...(values.tenantCode?.trim() ? { tenantCode: values.tenantCode.trim() } : {}),
        ...(values.fatherName?.trim() ? { fatherName: values.fatherName.trim() } : {}),
        ...(values.occupation?.trim() ? { occupation: values.occupation.trim() } : {}),
        ...(values.permanentAddress?.trim()
          ? { permanentAddress: values.permanentAddress.trim() }
          : {}),
        ...(emergencyContact ? { emergencyContact } : {}),
        ...(values.notes?.trim() ? { notes: values.notes.trim() } : {}),
      });
      toast.success('Tenant checked in successfully');
      setCheckInOpen(false);
      setSelectedRoomId('');
      reset();
      loadTenants({ page, limit: 10, ...(pgId ? { pgId } : {}), ...(status ? { status } : {}) });
    } catch (errMsg) {
      toast.error(typeof errMsg === 'string' ? errMsg : 'Check-in failed');
    }
  };

  const handleStatusChange = async (tenant, nextStatus) => {
    try {
      await editTenant(tenant._id, {
        status: nextStatus,
        ...(nextStatus === 'vacated' ? { actualCheckOutDate: new Date().toISOString() } : {}),
      });
      toast.success(`Tenant marked ${nextStatus}`);
    } catch (errMsg) {
      toast.error(typeof errMsg === 'string' ? errMsg : 'Failed to update status');
    }
  };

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
      key: 'room',
      header: 'PG / Room / Bed',
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-main">{row.pgId?.name || 'PG'}</p>
          <p className="text-[var(--text-secondary)]">
            Room {row.roomId?.roomNumber || '—'} &middot; Bed {row.bedId?.bedNumber || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'rent',
      header: 'Monthly Rent',
      render: (row) => (
        <div>
          <span className="font-semibold text-main">₹{row.monthlyRent}</span>
          {row.assignBy?.name && (
            <p className="text-[11px] text-[var(--text-secondary)]">By {row.assignBy.name}</p>
          )}
        </div>
      ),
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
      header: 'Actions',
      render: (row) => (
        <select
          value={row.status}
          disabled={actionLoading}
          onChange={(e) => handleStatusChange(row, e.target.value)}
          aria-label={`Change status for ${row.userId?.name || 'tenant'}`}
          className="rounded-md border border-border bg-surface px-2 py-1 text-xs text-main"
        >
          <option value="active">active</option>
          <option value="notice_period">notice_period</option>
          <option value="vacated">vacated</option>
        </select>
      ),
    },
  ];

  return (
    <OperationsLayout
      title="Tenants"
      subtitle="Check in new tenants, manage notice periods, and track room/bed assignments."
      actions={
        <Button
          onClick={() => setCheckInOpen(true)}
          className="bg-gradient-to-r from-orange-500 to-amber-500 text-white hover:brightness-110"
        >
          <Plus className="h-4 w-4" />
          Check-In Tenant
        </Button>
      }
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={pgId}
            onChange={(e) => {
              setPgId(e.target.value);
              setPage(1);
            }}
            className="min-h-10 rounded-lg border border-border bg-surface px-3 text-sm text-main"
          >
            <option value="">All PGs</option>
            {pgs.map((pg) => (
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
            className="min-h-10 rounded-lg border border-border bg-surface px-3 text-sm text-main"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="notice_period">Notice Period</option>
            <option value="vacated">Vacated</option>
          </select>
        </div>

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
        data={tenants}
        rowKey="_id"
        loading={loading}
        emptyTitle="No tenants found"
        emptyDescription="Click 'Check-In Tenant' to assign a tenant to an available bed."
      />

      <Pagination
        className="mt-5"
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={setPage}
      />

      <Modal
        open={checkInOpen}
        onClose={() => setCheckInOpen(false)}
        title="Check-In New Tenant"
        className="max-w-2xl"
      >
        <form onSubmit={handleSubmit(onCheckIn)} className="grid max-h-[70vh] gap-4 overflow-y-auto pr-1">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField
              label="Full Name"
              name="name"
              error={errors.name?.message}
              {...register('name', { required: 'Name is required', minLength: 3 })}
            />
            <InputField
              label="Username"
              name="username"
              error={errors.username?.message}
              {...register('username', { required: 'Username is required', minLength: 3 })}
            />
            <InputField
              label="Phone"
              name="phone"
              placeholder="9876543210"
              error={errors.phone?.message}
              {...register('phone', {
                required: 'Phone is required',
                pattern: { value: /^[6-9]\d{9}$/, message: 'Valid 10-digit mobile required' },
              })}
            />
            <InputField label="Email (optional)" name="email" type="email" {...register('email')} />
            <InputField
              label="Password"
              name="password"
              type="password"
              error={errors.password?.message}
              {...register('password', { required: 'Password is required', minLength: 8 })}
            />
            <InputField
              label="Check-In Date"
              name="checkInDate"
              type="date"
              {...register('checkInDate', { required: true })}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="grid gap-1.5">
              <label className="text-sm font-medium text-main" htmlFor="tenant-room">
                Room
              </label>
              <select
                id="tenant-room"
                className="min-h-11 rounded-lg border border-border bg-surface px-3 text-sm text-main"
                {...register('roomId', {
                  required: 'Room is required',
                  onChange: (e) => {
                    setSelectedRoomId(e.target.value);
                    setValue('bedId', '');
                  },
                })}
              >
                <option value="">Select Room</option>
                {rooms
                  .filter((r) => r.status === 'active' && r.hasVacancy)
                  .map((r) => (
                    <option key={r._id} value={r._id}>
                      Room {r.roomNumber} ({r.pgId?.name}) — {r.availableSlots} free
                    </option>
                  ))}
              </select>
            </div>

            <div className="grid gap-1.5">
              <label className="text-sm font-medium text-main" htmlFor="tenant-bed">
                Bed
              </label>
              <select
                id="tenant-bed"
                className="min-h-11 rounded-lg border border-border bg-surface px-3 text-sm text-main"
                {...register('bedId', { required: 'Bed is required' })}
              >
                <option value="">Select Bed</option>
                {availableBeds.map((b) => (
                  <option key={b._id} value={b._id}>
                    Bed {b.bedNumber} ({b.occupiedCount}/{b.capacity}) — ₹{b.monthlyRent}
                  </option>
                ))}
              </select>
            </div>

            <InputField
              label="Monthly Rent (optional)"
              name="monthlyRent"
              type="number"
              placeholder="Uses bed rent"
              {...register('monthlyRent')}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField
              label="Expected Check-Out (optional)"
              name="expectedCheckOutDate"
              type="date"
              {...register('expectedCheckOutDate')}
            />
            <InputField
              label="Tenant Code (auto if blank)"
              name="tenantCode"
              placeholder="e.g. TNT-101"
              {...register('tenantCode')}
            />
            <InputField label="Father's Name" name="fatherName" {...register('fatherName')} />
            <InputField label="Occupation" name="occupation" {...register('occupation')} />
          </div>
          <InputField label="Permanent Address" name="permanentAddress" {...register('permanentAddress')} />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <InputField
              label="Emergency Contact Name"
              name="emergencyName"
              {...register('emergencyName')}
            />
            <InputField
              label="Emergency Phone"
              name="emergencyPhone"
              placeholder="9876543210"
              error={errors.emergencyPhone?.message}
              {...register('emergencyPhone', {
                pattern: { value: /^([6-9]\d{9})?$/, message: 'Valid 10-digit mobile required' },
              })}
            />
            <InputField
              label="Relation"
              name="emergencyRelation"
              placeholder="Father / Mother"
              {...register('emergencyRelation')}
            />
          </div>

          <InputField label="Notes (optional)" name="notes" {...register('notes')} />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCheckInOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              loading={actionLoading}
              className="bg-gradient-to-r from-orange-500 to-amber-500 text-white"
            >
              Complete Check-In
            </Button>
          </div>
        </form>
      </Modal>
    </OperationsLayout>
  );
}
