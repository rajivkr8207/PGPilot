import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Building2, Edit2, MapPin, Phone, Plus } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '../../../components/common/Button.jsx';
import InputField from '../../../components/common/InputField.jsx';
import Loader from '../../../components/common/Loader.jsx';
import Badge from '../../../components/ui/Badge.jsx';
import Card from '../../../components/ui/Card.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import OperationsLayout from '../../shared/components/OperationsLayout.jsx';
import { useOwner } from '../hooks/useOwner.js';

export default function MyPgsPage() {
  const {
    pgs,
    pgLimit,
    pgsPagination,
    loading,
    actionLoading,
    error,
    loadMyPgs,
    addPg,
    editPg,
  } = useOwner();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPg, setEditingPg] = useState(null);
  const registeredPgCount = pgsPagination.total;
  const canCreatePg = registeredPgCount < pgLimit;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  useEffect(() => {
    loadMyPgs({ limit: 50 });
  }, [loadMyPgs]);

  const openCreate = () => {
    setEditingPg(null);
    reset({
      name: '',
      pgType: 'BOYS',
      contactNumber: '',
      email: '',
      description: '',
      totalFloors: 1,
      street: '',
      area: '',
      city: '',
      state: '',
      pincode: '',
      amenitiesText: 'WiFi, Power Backup, CCTV',
    });
    setModalOpen(true);
  };

  const openEdit = (pg) => {
    setEditingPg(pg);
    reset({
      name: pg.name || '',
      pgType: pg.pgType || 'BOYS',
      contactNumber: pg.contactNumber || '',
      email: pg.email || '',
      description: pg.description || '',
      totalFloors: pg.totalFloors ?? 1,
      street: pg.address?.street || '',
      area: pg.address?.area || '',
      city: pg.address?.city || '',
      state: pg.address?.state || '',
      pincode: pg.address?.pincode || '',
      amenitiesText: (pg.amenities || []).join(', '),
    });
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    const payload = {
      name: values.name.trim(),
      pgType: values.pgType,
      contactNumber: values.contactNumber.trim(),
      ...(values.email?.trim() ? { email: values.email.trim() } : {}),
      ...(values.description?.trim() ? { description: values.description.trim() } : {}),
      totalFloors: Number(values.totalFloors) || 0,
      address: {
        street: values.street?.trim() || '',
        area: values.area?.trim() || '',
        city: values.city.trim(),
        state: values.state.trim(),
        pincode: values.pincode.trim(),
      },
      amenities: values.amenitiesText
        ? values.amenitiesText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [],
    };

    try {
      if (editingPg) {
        await editPg(editingPg._id, payload);
        toast.success('PG details updated');
      } else {
        await addPg(payload);
        toast.success('PG created with auto-generated PG Code');
      }
      setModalOpen(false);
    } catch (errMsg) {
      toast.error(typeof errMsg === 'string' ? errMsg : 'Failed to save PG');
    }
  };

  return (
    <OperationsLayout
      title="My PGs"
      subtitle="Manage your PG profiles. Additional PGs require admin approval."
      actions={
        canCreatePg &&
        !loading && (
          <Button
            onClick={openCreate}
            className="bg-gradient-to-r from-orange-500 to-amber-500 text-white hover:brightness-110"
          >
            <Plus className="h-4 w-4" />
            Add PG
          </Button>
        )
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

      {loading ? (
        <Loader className="py-16" label="Loading your PGs..." />
      ) : pgs.length === 0 ? (
        <Card className="p-10 text-center">
          <Building2 className="mx-auto h-10 w-10 text-[var(--text-muted)]" />
          <h2 className="mt-3 text-base font-semibold text-main">No PGs registered yet</h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Click &quot;Add PG&quot; to set up your PG details and generate your PG Code.
          </p>
        </Card>
      ) : (
        <>
          {!canCreatePg && (
            <p className="mb-4 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-[var(--text-secondary)]">
              You have used all {pgLimit} approved PG slot{pgLimit === 1 ? '' : 's'}. Contact the
              admin to request approval for another PG.
            </p>
          )}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {pgs.map((pg) => (
              <Card key={pg._id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold text-main">{pg.name}</h2>
                    {pg.pgCode && (
                      <span className="rounded bg-surface-soft px-2 py-0.5 font-mono text-xs font-semibold text-orange-600 dark:text-amber-400">
                        {pg.pgCode}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-2">
                    <Badge tone="primary">{pg.pgType}</Badge>
                    <Badge tone={pg.isActive ? 'success' : 'neutral'}>
                      {pg.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                </div>

                <Button variant="secondary" size="sm" onClick={() => openEdit(pg)}>
                  <Edit2 className="h-3.5 w-3.5" />
                  Edit
                </Button>
              </div>

              <div className="mt-4 space-y-1.5 text-xs text-[var(--text-secondary)]">
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  {[
                    pg.address?.street,
                    pg.address?.area,
                    pg.address?.city,
                    pg.address?.state,
                    pg.address?.pincode,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </p>
                <p className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 shrink-0" />
                  {pg.contactNumber} {pg.email ? `· ${pg.email}` : ''}
                </p>
              </div>

              {pg.description && (
                <p className="mt-3 text-xs text-[var(--text-secondary)]">{pg.description}</p>
              )}

              {pg.amenities?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {pg.amenities.map((amenity) => (
                    <span
                      key={amenity}
                      className="rounded-md border border-border bg-surface-soft px-2 py-0.5 text-[11px] text-main"
                    >
                      {amenity}
                    </span>
                  ))}
                </div>
              )}
              </Card>
            ))}
          </div>
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPg ? 'Update PG Details' : 'Create New PG'}
        className="max-w-2xl"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="grid max-h-[70vh] gap-4 overflow-y-auto pr-1">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField
              label="PG Name"
              name="name"
              placeholder="e.g. Sunshine Boys PG"
              error={errors.name?.message}
              {...register('name', { required: 'PG name is required' })}
            />
            <div className="grid gap-1.5">
              <label className="text-sm font-medium text-main" htmlFor="pgType">
                PG Type
              </label>
              <select
                id="pgType"
                className="min-h-11 rounded-lg border border-border bg-surface px-3 text-sm text-main"
                {...register('pgType', { required: true })}
              >
                <option value="BOYS">Boys</option>
                <option value="GIRLS">Girls</option>
                <option value="CO_LIVING">Co-Living</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <InputField
              label="Contact Number"
              name="contactNumber"
              placeholder="9876543210"
              error={errors.contactNumber?.message}
              {...register('contactNumber', {
                required: 'Contact number is required',
                pattern: { value: /^[6-9]\d{9}$/, message: 'Valid 10-digit mobile required' },
              })}
            />
            <InputField
              label="Email (optional)"
              name="email"
              type="email"
              placeholder="pg@example.com"
              {...register('email')}
            />
            <InputField
              label="Total Floors"
              name="totalFloors"
              type="number"
              {...register('totalFloors')}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField label="Street" name="street" placeholder="12 MG Road" {...register('street')} />
            <InputField label="Area" name="area" placeholder="Indiranagar" {...register('area')} />
            <InputField
              label="City"
              name="city"
              placeholder="Bengaluru"
              error={errors.city?.message}
              {...register('city', { required: 'City is required' })}
            />
            <InputField
              label="State"
              name="state"
              placeholder="Karnataka"
              error={errors.state?.message}
              {...register('state', { required: 'State is required' })}
            />
            <InputField
              label="Pincode"
              name="pincode"
              placeholder="560038"
              error={errors.pincode?.message}
              {...register('pincode', {
                required: 'Pincode is required',
                pattern: { value: /^\d{6}$/, message: '6-digit pincode required' },
              })}
            />
            <InputField
              label="Amenities (comma-separated)"
              name="amenitiesText"
              placeholder="WiFi, Power Backup, CCTV"
              {...register('amenitiesText')}
            />
          </div>

          <InputField
            label="Description"
            name="description"
            placeholder="Brief details about your PG..."
            {...register('description')}
          />

          <div className="flex justify-end gap-2.5 border-t border-border pt-4">
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={actionLoading}>
              Cancel
            </Button>
            <Button
              type="submit"
              loading={actionLoading}
              className="bg-gradient-to-r from-orange-500 to-amber-500 text-white hover:brightness-110"
            >
              {editingPg ? 'Save Changes' : 'Create PG'}
            </Button>
          </div>
        </form>
      </Modal>
    </OperationsLayout>
  );
}
