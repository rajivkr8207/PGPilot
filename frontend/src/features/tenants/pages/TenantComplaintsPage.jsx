import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import Button from '../../../components/common/Button.jsx';
import Card from '../../../components/ui/Card.jsx';
import Badge from '../../../components/ui/Badge.jsx';
import InputField from '../../../components/common/InputField.jsx';
import TenantPortalLayout from '../components/TenantPortalLayout.jsx';
import { useTenantPortal } from '../hooks/useTenantPortal.js';
import { formatDate, titleCase } from '../utils/tenantFormat.js';

const categories = ['electricity', 'water', 'cleaning', 'food', 'maintenance', 'internet', 'other'];

export default function TenantComplaintsPage() {
  const { myProfile, portalComplaints, portalActionLoading, submitComplaint } = useTenantPortal();
  const canSubmit = myProfile.status !== 'vacated';
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: { title: '', description: '', category: 'maintenance', priority: 'medium' },
  });

  const onSubmit = async (values) => {
    const roomId = myProfile.roomId?._id || myProfile.roomId;
    if (!roomId) {
      toast.error('Your room assignment is unavailable. Please contact your PG manager.');
      return;
    }

    try {
      await submitComplaint({
        roomId,
        title: values.title.trim(),
        description: values.description.trim(),
        category: values.category,
        priority: values.priority,
      });
      toast.success('Your request has been sent to the PG team');
      reset({ title: '', description: '', category: 'maintenance', priority: 'medium' });
    } catch (error) {
      toast.error(typeof error === 'string' ? error : 'Could not submit your request');
    }
  };

  return (
    <TenantPortalLayout
      title="Requests & complaints"
      subtitle="Report an issue to your PG team and follow its progress here."
    >
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Card className="p-5 sm:p-6">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-main">Create a request</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {canSubmit
                ? 'Your room assignment is attached automatically.'
                : 'Vacated residents cannot submit new requests. Contact the PG team if you need help.'}
            </p>
          </div>
          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
            <InputField
              label="Subject"
              name="title"
              placeholder="What do you need help with?"
              error={errors.title?.message}
              {...register('title', {
                required: 'Please enter a subject',
                minLength: { value: 3, message: 'Use at least 3 characters' },
                maxLength: { value: 150, message: 'Use no more than 150 characters' },
              })}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <label htmlFor="tenant-complaint-category" className="text-sm font-medium text-main">
                  Category
                </label>
                <select
                  id="tenant-complaint-category"
                  className="min-h-11 rounded-lg border border-border bg-surface px-3 text-sm text-main"
                  {...register('category', { required: true })}
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {titleCase(category)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-1.5">
                <label htmlFor="tenant-complaint-priority" className="text-sm font-medium text-main">
                  Priority
                </label>
                <select
                  id="tenant-complaint-priority"
                  className="min-h-11 rounded-lg border border-border bg-surface px-3 text-sm text-main"
                  {...register('priority', { required: true })}
                >
                  {['low', 'medium', 'high', 'urgent'].map((priority) => (
                    <option key={priority} value={priority}>
                      {titleCase(priority)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid gap-1.5">
              <label htmlFor="tenant-complaint-description" className="text-sm font-medium text-main">
                Description
              </label>
              <textarea
                id="tenant-complaint-description"
                rows={5}
                placeholder="Share a few details so the team can help."
                className="resize-y rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-main placeholder:text-[var(--text-muted)]"
                aria-invalid={Boolean(errors.description)}
                {...register('description', {
                  required: 'Please describe the issue',
                  maxLength: { value: 2000, message: 'Use no more than 2,000 characters' },
                })}
              />
              {errors.description && (
                <p className="text-xs text-red-600 dark:text-red-400">{errors.description.message}</p>
              )}
            </div>
            <Button
              type="submit"
              loading={portalActionLoading}
              disabled={!canSubmit}
              className="w-full bg-gradient-to-r from-orange-500 to-amber-500 text-white hover:brightness-110 sm:w-fit"
            >
              Send request
            </Button>
          </form>
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-main">Your request history</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Updates from your PG owner or manager will appear here.
            </p>
          </div>
          {portalComplaints.length === 0 ? (
            <p className="rounded-xl bg-surface-soft/60 px-4 py-8 text-center text-sm text-[var(--text-secondary)]">
              You haven&apos;t submitted any requests yet.
            </p>
          ) : (
            <div className="space-y-3">
              {portalComplaints.map((complaint) => (
                <article key={complaint._id} className="rounded-xl border border-border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="break-words text-sm font-semibold text-main">{complaint.title}</h3>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        {titleCase(complaint.category)} · {formatDate(complaint.createdAt)}
                      </p>
                    </div>
                    <Badge
                      tone={
                        complaint.status === 'resolved'
                          ? 'success'
                          : complaint.status === 'rejected'
                            ? 'danger'
                            : complaint.status === 'in_progress'
                              ? 'primary'
                              : 'warning'
                      }
                    >
                      {titleCase(complaint.status)}
                    </Badge>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[var(--text-secondary)]">
                    {complaint.description}
                  </p>
                  {complaint.resolutionNote && (
                    <div className="mt-3 rounded-lg bg-emerald-500/10 px-3 py-2.5">
                      <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        Update from the PG team
                      </p>
                      <p className="mt-1 text-sm text-[var(--text-secondary)]">
                        {complaint.resolutionNote}
                      </p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </Card>
      </div>
    </TenantPortalLayout>
  );
}
