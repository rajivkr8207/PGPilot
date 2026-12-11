import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { Eye, EyeOff, Lock, Sparkles, User } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '../../../components/common/Button.jsx';
import InputField from '../../../components/common/InputField.jsx';
import { useAuth } from '../hooks/useAuth.js';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, roleDashboardPath, login, actionLoading, error, clearError } = useAuth();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      identifier: '',
      password: '',
    },
  });

  useEffect(() => {
    return () => {
      clearError();
    };
  }, [clearError]);

  if (isAuthenticated) {
    const redirectTo = location.state?.from?.pathname || roleDashboardPath || '/profile';
    return <Navigate to={redirectTo} replace />;
  }

  const onSubmit = async (values) => {
    try {
      await login({
        identifier: values.identifier.trim(),
        password: values.password,
      });
      toast.success('Signed in successfully');
      const redirectTo = location.state?.from?.pathname;
      if (redirectTo) {
        navigate(redirectTo, { replace: true });
      }
    } catch (errMessage) {
      toast.error(typeof errMessage === 'string' ? errMessage : 'Login failed');
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 text-slate-900 transition-colors duration-200 dark:bg-slate-950 dark:text-slate-50">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-orange-500/15 via-amber-400/5 to-transparent dark:from-orange-500/20 dark:via-amber-500/5 dark:to-transparent"
      />

      <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8 dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-2xl dark:shadow-black/40">
        <div className="mb-6 text-center">
          <Link
            to="/"
            className="mx-auto inline-flex items-center gap-2 text-slate-900 dark:text-white"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-400 text-white shadow-sm shadow-orange-500/30">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="text-xl font-bold tracking-tight">NovaUI</span>
          </Link>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Welcome back
          </h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Sign in with your username, email, or phone number
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-600 dark:text-red-400"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
          <InputField
            label="Username, Email, or Phone"
            name="identifier"
            type="text"
            autoComplete="username"
            placeholder="e.g. rahul.pg or rahul@example.com"
            leadingIcon={User}
            error={errors.identifier?.message}
            {...register('identifier', {
              required: 'Username, email, or phone is required',
              validate: (value) => {
                const trimmed = value.trim();
                const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
                const isPhone = /^\+?[0-9]{10,15}$/.test(trimmed);
                const isUsername = /^[a-zA-Z0-9._-]{3,30}$/.test(trimmed);
                return (
                  isEmail ||
                  isPhone ||
                  isUsername ||
                  'Enter a valid username, email, or 10-digit phone number'
                );
              },
            })}
          />

          <div className="relative">
            <InputField
              label="Password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              leadingIcon={Lock}
              className="pr-10"
              error={errors.password?.message}
              {...register('password', {
                required: 'Password is required',
              })}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-[38px] text-slate-400 transition-colors hover:text-slate-600 dark:hover:text-slate-200"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <Button
            type="submit"
            fullWidth
            size="lg"
            loading={actionLoading}
            className="mt-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/25 hover:brightness-110"
          >
            Sign In
          </Button>
        </form>

        <div className="mt-6 text-center">
          <Link
            to="/"
            className="text-xs font-medium text-slate-500 transition-colors hover:text-orange-600 dark:text-slate-400 dark:hover:text-amber-400"
          >
            &larr; Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
