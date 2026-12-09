import { useEffect } from "react";
import { Building2, UserRound } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import Button from "../../../components/common/Button.jsx";
import InputField from "../../../components/common/InputField.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import { useSelector } from "react-redux";

const phonePattern = {
  value: /^[6-9]\d{9}$/,
  message: "Enter a valid 10-digit Indian mobile number.",
};

function OwnerOnboardingModal({ open, onClose, onSubmit, onClearError }) {
  const { createOwnerStatus, createOwnerError } = useSelector((state) => state.superadmin);
  const { register, handleSubmit, reset, control, formState: { errors } } = useForm();
  const isSubmitting = createOwnerStatus === "loading";
  const ownerEmail = useWatch({ control, name: "owner.email" });
  const ownerPhone = useWatch({ control, name: "owner.phone" });

  useEffect(() => {
    if (open) {
      reset();
      onClearError();
    }
  }, [open, onClearError, reset]);

  const submit = async (values) => {
    const created = await onSubmit({
      owner: {
        ...values.owner,
        email: values.owner.email || undefined,
        phone: values.owner.phone || undefined,
      },
      organization: {
        ...values.organization,
        email: values.organization.email || undefined,
        pincode: values.organization.pincode || undefined,
      },
      property: {
        ...values.property,
        totalFloors: Number(values.property.totalFloors),
      },
    });

    if (created) {
      window.dispatchEvent(new CustomEvent("pgpilot:toast", {
        detail: "Owner, organization, and first property added successfully.",
      }));
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={isSubmitting ? undefined : onClose}
      closeOnOverlay={!isSubmitting}
      title="Add a PG owner"
      description="Create the owner account, organization, and first property together."
      className="max-h-[92vh] max-w-3xl overflow-y-auto"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>Cancel</Button>
          <Button type="submit" form="owner-onboarding-form" loading={isSubmitting}>
            Create owner setup
          </Button>
        </>
      }
    >
      <form id="owner-onboarding-form" onSubmit={handleSubmit(submit)} className="grid gap-7">
        {createOwnerError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300" role="alert">
            {createOwnerError}
          </div>
        )}

        <section>
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-main">
            <UserRound size={17} className="text-primary" /> Owner account
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              label="Full name"
              autoComplete="name"
              error={errors.owner?.name?.message}
              {...register("owner.name", { required: "Enter the owner's full name.", minLength: { value: 3, message: "Use at least 3 characters." } })}
            />
            <InputField
              label="Username"
              autoComplete="username"
              error={errors.owner?.username?.message}
              {...register("owner.username", {
                required: "Enter a username.",
                minLength: { value: 3, message: "Use at least 3 characters." },
                pattern: { value: /^[a-zA-Z0-9._-]+$/, message: "Use letters, numbers, dots, underscores, or hyphens." },
              })}
            />
            <InputField
              label="Email address"
              type="email"
              autoComplete="off"
              error={errors.owner?.email?.message}
              {...register("owner.email", {
                validate: (value) =>
                  Boolean(value || ownerPhone) || "Enter an owner email or phone number.",
              })}
            />
            <InputField
              label="Phone number"
              type="tel"
              autoComplete="tel"
              maxLength={10}
              error={errors.owner?.phone?.message}
              {...register("owner.phone", {
                validate: (value) => {
                  if (!value && !ownerEmail) return "Enter an owner email or phone number.";
                  return !value || phonePattern.value.test(value) || phonePattern.message;
                },
              })}
            />
            <InputField
              label="Temporary password"
              type="password"
              autoComplete="new-password"
              helperText="At least 8 characters."
              error={errors.owner?.password?.message}
              {...register("owner.password", { required: "Set a temporary password.", minLength: { value: 8, message: "Use at least 8 characters." } })}
            />
          </div>
        </section>

        <section className="border-t border-border pt-6">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-main">
            <Building2 size={17} className="text-primary" /> Organization
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              label="Organization name"
              error={errors.organization?.name?.message}
              {...register("organization.name", { required: "Enter an organization name.", minLength: { value: 3, message: "Use at least 3 characters." } })}
            />
            <InputField
              label="Organization phone"
              type="tel"
              maxLength={10}
              error={errors.organization?.phone?.message}
              {...register("organization.phone", { required: "Enter the organization phone.", pattern: phonePattern })}
            />
            <InputField
              label="Organization email"
              type="email"
              error={errors.organization?.email?.message}
              {...register("organization.email")}
            />
            <InputField label="Address" {...register("organization.address")} />
            <InputField label="City" {...register("organization.city")} />
            <InputField label="State" {...register("organization.state")} />
            <InputField
              label="PIN code"
              maxLength={6}
              error={errors.organization?.pincode?.message}
              {...register("organization.pincode", { pattern: { value: /^\d{6}$/, message: "Enter a 6-digit PIN code." } })}
            />
          </div>
        </section>

        <section className="border-t border-border pt-6">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-main">
            <Building2 size={17} className="text-primary" /> First property
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              label="Property name"
              error={errors.property?.name?.message}
              {...register("property.name", { required: "Enter the property name." })}
            />
            <InputField
              label="Contact phone"
              type="tel"
              maxLength={10}
              error={errors.property?.contactNumber?.message}
              {...register("property.contactNumber", { required: "Enter the property contact phone.", pattern: phonePattern })}
            />
            <InputField
              label="Street address"
              className="sm:col-span-2"
              error={errors.property?.address?.message}
              {...register("property.address", { required: "Enter the property address.", minLength: { value: 5, message: "Use at least 5 characters." } })}
            />
            <InputField
              label="City"
              error={errors.property?.city?.message}
              {...register("property.city", { required: "Enter the city." })}
            />
            <InputField
              label="State"
              error={errors.property?.state?.message}
              {...register("property.state", { required: "Enter the state." })}
            />
            <InputField
              label="PIN code"
              maxLength={6}
              error={errors.property?.pincode?.message}
              {...register("property.pincode", { required: "Enter the PIN code.", pattern: { value: /^\d{6}$/, message: "Enter a 6-digit PIN code." } })}
            />
            <InputField
              label="Number of floors"
              type="number"
              min="1"
              max="100"
              error={errors.property?.totalFloors?.message}
              {...register("property.totalFloors", { required: "Enter the number of floors.", min: { value: 1, message: "At least 1 floor is required." }, max: { value: 100, message: "Maximum 100 floors." } })}
            />
            <label className="grid gap-1.5 text-sm font-medium text-main">
              Property type
              <select
                className="min-h-11 rounded-lg border border-border bg-surface px-3 text-main focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                {...register("property.genderType", { required: true })}
              >
                <option value="boys">Boys</option>
                <option value="girls">Girls</option>
                <option value="co_living">Co-living</option>
              </select>
            </label>
            <label className="grid gap-1.5 text-sm font-medium text-main sm:col-span-2">
              Description <span className="font-normal text-[var(--text-muted)]">(optional)</span>
              <textarea
                rows={3}
                maxLength={1000}
                className="rounded-lg border border-border bg-surface px-3 py-2 text-main placeholder:text-[var(--text-muted)] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="A short overview of the property"
                {...register("property.description")}
              />
            </label>
          </div>
        </section>
      </form>
    </Modal>
  );
}

export default OwnerOnboardingModal;
