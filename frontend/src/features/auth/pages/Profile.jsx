import { useRef } from 'react';
import { useForm } from 'react-hook-form';
import { Camera, KeyRound, LogOut, Mail, Phone, Shield, User as UserIcon } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '../../../components/common/Button.jsx';
import InputField from '../../../components/common/InputField.jsx';
import { ROLE_LABELS } from '../../../constants/roles.js';
import { useAuth } from '../hooks/useAuth.js';

export default function Profile() {
  const { user, actionLoading, logout, updatePassword, uploadAvatar } = useAuth();
  const fileInputRef = useRef(null);

  const {
    register,
    handleSubmit,
    reset,
    getValues,
    formState: { errors },
  } = useForm({
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      await uploadAvatar(file);
      toast.success('Profile avatar updated');
    } catch (errMessage) {
      toast.error(typeof errMessage === 'string' ? errMessage : 'Failed to update avatar');
    } finally {
      event.target.value = '';
    }
  };

  const onChangePassword = async (values) => {
    try {
      await updatePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      toast.success('Password changed. Please sign in again.');
      reset();
    } catch (errMessage) {
      toast.error(typeof errMessage === 'string' ? errMessage : 'Failed to change password');
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.info('Logged out successfully');
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900 transition-colors duration-200 sm:px-6 lg:px-8 dark:bg-slate-950 dark:text-slate-50">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex items-center gap-4">
            <div className="relative">
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="h-16 w-16 rounded-full border border-slate-200 object-cover dark:border-slate-700"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-amber-400 text-xl font-bold text-white">
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Upload avatar"
                className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition-colors hover:text-orange-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:text-amber-400"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
            </div>

            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">{user?.name}</h1>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/10 px-2.5 py-0.5 text-xs font-semibold text-orange-600 dark:text-amber-400">
                  <Shield className="h-3 w-3" />
                  {ROLE_LABELS[user?.role] || user?.role}
                </span>
                {user?.username && (
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    @{user.username}
                  </span>
                )}
              </div>
            </div>
          </div>

          <Button variant="secondary" onClick={handleLogout} loading={actionLoading}>
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>

        {/* Account Details */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Account Information
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <UserIcon className="h-3.5 w-3.5" />
                Username
              </div>
              <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                {user?.username || '—'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <Mail className="h-3.5 w-3.5" />
                Email
              </div>
              <p className="mt-1.5 truncate text-sm font-semibold text-slate-900 dark:text-white">
                {user?.email || '—'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <Phone className="h-3.5 w-3.5" />
                Phone
              </div>
              <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                {user?.phone || '—'}
              </p>
            </div>
          </div>
        </div>

        {/* Change Password */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Change Password
          </h2>
          <form
            onSubmit={handleSubmit(onChangePassword)}
            className="mt-4 grid max-w-md gap-4"
            noValidate
          >
            <InputField
              label="Current Password"
              name="currentPassword"
              type="password"
              leadingIcon={KeyRound}
              error={errors.currentPassword?.message}
              {...register('currentPassword', { required: 'Current password is required' })}
            />

            <InputField
              label="New Password"
              name="newPassword"
              type="password"
              leadingIcon={KeyRound}
              error={errors.newPassword?.message}
              {...register('newPassword', {
                required: 'New password is required',
                minLength: { value: 8, message: 'Password must be at least 8 characters' },
              })}
            />

            <InputField
              label="Confirm New Password"
              name="confirmPassword"
              type="password"
              leadingIcon={KeyRound}
              error={errors.confirmPassword?.message}
              {...register('confirmPassword', {
                required: 'Please confirm your new password',
                validate: (val) => val === getValues('newPassword') || 'Passwords do not match',
              })}
            />

            <Button
              type="submit"
              loading={actionLoading}
              className="w-fit bg-gradient-to-r from-orange-500 to-amber-500 text-white hover:brightness-110"
            >
              Update Password
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
