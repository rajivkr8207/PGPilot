import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Lock, Mail, Phone, User } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '../../../components/common/Button.jsx';
import InputField from '../../../components/common/InputField.jsx';
import Modal from '../../../components/ui/Modal.jsx';

export default function CreateOwnerModal({ open, onClose, onCreate, loading }) {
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
    },
  });

  useEffect(() => {
    if (!open) reset();
  }, [open, reset]);

  const onSubmit = async (values) => {
    const payload = {
      name: values.name.trim(),
      username: values.username.trim().toLowerCase(),
      password: values.password,
      ...(values.email?.trim() ? { email: values.email.trim().toLowerCase() } : {}),
      ...(values.phone?.trim() ? { phone: values.phone.trim() } : {}),
    };

    try {
      await onCreate(payload);
      toast.success('PG Owner account created successfully');
      onClose();
    } catch (errMessage) {
      toast.error(typeof errMessage === 'string' ? errMessage : 'Failed to create owner');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add PG Owner"
      description="Create a new PG Owner account. They can log in and add their PG details, rooms, and managers."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
        <InputField
          label="Full Name"
          name="name"
          placeholder="e.g. Rajesh Sharma"
          leadingIcon={User}
          error={errors.name?.message}
          {...register('name', {
            required: 'Full name is required',
            minLength: { value: 3, message: 'Name must be at least 3 characters' },
            maxLength: { value: 50, message: 'Name cannot exceed 50 characters' },
          })}
        />

        <InputField
          label="Username"
          name="username"
          placeholder="e.g. rajesh.pg"
          leadingIcon={User}
          error={errors.username?.message}
          {...register('username', {
            required: 'Username is required',
            minLength: { value: 3, message: 'Username must be at least 3 characters' },
            maxLength: { value: 30, message: 'Username cannot exceed 30 characters' },
            pattern: {
              value: /^[a-zA-Z0-9._-]+$/,
              message: 'Only letters, numbers, dots, underscores, or hyphens allowed',
            },
          })}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InputField
            label="Email"
            name="email"
            type="email"
            placeholder="owner@example.com"
            leadingIcon={Mail}
            error={errors.email?.message}
            {...register('email', {
              validate: (value) => {
                const emailVal = value?.trim();
                const phoneVal = getValues('phone')?.trim();
                if (!emailVal && !phoneVal) {
                  return 'Provide at least email or phone';
                }
                if (emailVal && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
                  return 'Enter a valid email address';
                }
                return true;
              },
            })}
          />

          <InputField
            label="Phone Number"
            name="phone"
            type="tel"
            placeholder="9876543210"
            leadingIcon={Phone}
            error={errors.phone?.message}
            {...register('phone', {
              validate: (value) => {
                const phoneVal = value?.trim();
                const emailVal = getValues('email')?.trim();
                if (!phoneVal && !emailVal) {
                  return 'Provide at least email or phone';
                }
                if (phoneVal && !/^[6-9]\d{9}$/.test(phoneVal)) {
                  return 'Enter a valid 10-digit Indian mobile number';
                }
                return true;
              },
            })}
          />
        </div>

        <InputField
          label="Temporary Password"
          name="password"
          type="password"
          placeholder="Minimum 8 characters"
          leadingIcon={Lock}
          error={errors.password?.message}
          {...register('password', {
            required: 'Password is required',
            minLength: { value: 8, message: 'Password must be at least 8 characters' },
          })}
        />

        <div className="mt-2 flex justify-end gap-2.5 border-t border-border pt-4">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            type="submit"
            loading={loading}
            className="bg-gradient-to-r from-orange-500 to-amber-500 text-white hover:brightness-110"
          >
            Create Owner
          </Button>
        </div>
      </form>
    </Modal>
  );
}
