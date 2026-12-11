import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Lock, Mail, Phone, Plus, User } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '../../../components/common/Button.jsx';
import DataTable from '../../../components/common/DataTable.jsx';
import InputField from '../../../components/common/InputField.jsx';
import Badge from '../../../components/ui/Badge.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import OperationsLayout from '../../shared/components/OperationsLayout.jsx';
import { useOwner } from '../hooks/useOwner.js';

export default function ManagerManagementPage() {
  const {
    assignments,
    loading,
    actionLoading,
    error,
    loadManagers,
    createManager,
    toggleAssignment,
  } = useOwner();
  const [modalOpen, setModalOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    getValues,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: '',
      username: '',
      email: '',
      phone: '',
      password: '',
      notes: '',
    },
  });

  useEffect(() => {
    loadManagers({ limit: 50 });
  }, [loadManagers]);

  const onSubmit = async (values) => {
    try {
      await createManager({
        manager: {
          name: values.name.trim(),
          username: values.username.trim().toLowerCase(),
          password: values.password,
          ...(values.email?.trim() ? { email: values.email.trim().toLowerCase() } : {}),
          ...(values.phone?.trim() ? { phone: values.phone.trim() } : {}),
        },
        startDate: new Date().toISOString(),
        notes: values.notes?.trim() || undefined,
      });
      toast.success('Manager created and assigned successfully');
      reset();
      setModalOpen(false);
    } catch (errMsg) {
      toast.error(typeof errMsg === 'string' ? errMsg : 'Failed to create manager');
    }
  };

  const handleToggleStatus = async (assignment) => {
    const nextStatus = assignment.status === 'active' ? 'inactive' : 'active';
    try {
      await toggleAssignment(assignment._id, { status: nextStatus });
      toast.success(`Assignment marked ${nextStatus}`);
    } catch (errMsg) {
      toast.error(typeof errMsg === 'string' ? errMsg : 'Failed to update assignment');
    }
  };

  const columns = [
    {
      key: 'manager',
      header: 'Manager',
      render: (row) => (
        <div>
          <p className="font-semibold text-main">{row.managerId?.name || '—'}</p>
          <p className="text-xs text-[var(--text-secondary)]">
            {row.managerId?.phone || row.managerId?.email || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'startDate',
      header: 'Start Date',
      render: (row) => (
        <span className="text-xs text-main">
          {row.startDate ? new Date(row.startDate).toLocaleDateString('en-IN') : '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge tone={row.status === 'active' ? 'success' : 'neutral'}>{row.status}</Badge>
      ),
    },
    {
      key: 'notes',
      header: 'Notes',
      render: (row) => (
        <span className="text-xs text-[var(--text-secondary)]">{row.notes || '—'}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <Button
          variant="secondary"
          size="sm"
          disabled={actionLoading}
          onClick={() => handleToggleStatus(row)}
        >
          {row.status === 'active' ? 'Deactivate' : 'Reactivate'}
        </Button>
      ),
    },
  ];

  return (
    <OperationsLayout
      title="PG Managers"
      subtitle="Create manager accounts and manage their active assignment to your PGs."
      actions={
        <Button
          onClick={() => setModalOpen(true)}
          className="bg-gradient-to-r from-orange-500 to-amber-500 text-white hover:brightness-110"
        >
          <Plus className="h-4 w-4" />
          Add Manager
        </Button>
      }
    >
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
        data={assignments}
        rowKey="_id"
        loading={loading}
        emptyTitle="No Managers assigned yet"
        emptyDescription="Add a manager so they can help manage rooms, beds, tenants, bills, and complaints."
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add & Assign PG Manager"
        description="Creates a PG Manager login and assigns them to your PGs."
      >
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
          <InputField
            label="Full Name"
            name="name"
            placeholder="e.g. Amit Verma"
            leadingIcon={User}
            error={errors.name?.message}
            {...register('name', {
              required: 'Name is required',
              minLength: { value: 3, message: 'Minimum 3 characters' },
            })}
          />
          <InputField
            label="Username"
            name="username"
            placeholder="e.g. amit.manager"
            leadingIcon={User}
            error={errors.username?.message}
            {...register('username', {
              required: 'Username is required',
              pattern: {
                value: /^[a-zA-Z0-9._-]{3,30}$/,
                message: '3-30 letters, numbers, dots, underscores, or hyphens',
              },
            })}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField
              label="Email"
              name="email"
              type="email"
              placeholder="manager@example.com"
              leadingIcon={Mail}
              error={errors.email?.message}
              {...register('email', {
                validate: (v) =>
                  Boolean(v?.trim() || getValues('phone')?.trim()) || 'Email or phone is required',
              })}
            />
            <InputField
              label="Phone"
              name="phone"
              placeholder="9876543210"
              leadingIcon={Phone}
              error={errors.phone?.message}
              {...register('phone', {
                validate: (v) => {
                  const val = v?.trim();
                  if (!val && !getValues('email')?.trim()) return 'Email or phone is required';
                  if (val && !/^[6-9]\d{9}$/.test(val)) return 'Valid 10-digit mobile required';
                  return true;
                },
              })}
            />
          </div>
          <InputField
            label="Password"
            name="password"
            type="password"
            placeholder="Minimum 8 characters"
            leadingIcon={Lock}
            error={errors.password?.message}
            {...register('password', {
              required: 'Password is required',
              minLength: { value: 8, message: 'Minimum 8 characters' },
            })}
          />
          <InputField label="Notes (optional)" name="notes" placeholder="Night shift / Floor 1-2" {...register('notes')} />

          <div className="flex justify-end gap-2.5 border-t border-border pt-4">
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={actionLoading}>
              Cancel
            </Button>
            <Button
              type="submit"
              loading={actionLoading}
              className="bg-gradient-to-r from-orange-500 to-amber-500 text-white hover:brightness-110"
            >
              Create &amp; Assign
            </Button>
          </div>
        </form>
      </Modal>
    </OperationsLayout>
  );
}
