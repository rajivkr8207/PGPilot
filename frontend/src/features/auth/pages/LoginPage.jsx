import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { Building2 } from "lucide-react";
import { useSelector } from "react-redux";
import { ROLES } from "../../../constants/roles.js";
import Button from "../../../components/common/Button.jsx";
import InputField from "../../../components/common/InputField.jsx";
import { useLoginForm } from "../hooks/useAuthForms.js";

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, status, error } = useSelector((state) => state.auth);
  const dashboardPathForRole = (role) => {
    if (role === ROLES.SUPER_ADMIN) return "/superadmin/dashboard";
    if (role === ROLES.PG_OWNER) return "/owner/dashboard";
    if (role === ROLES.PG_MANAGER) return "/manager/dashboard";
    return "/";
  };
  const redirectPath =
    location.state?.from?.pathname ||
    dashboardPathForRole(user?.role);
  const {
    registerField,
    errors,
    isSubmitting,
    handleSubmit,
  } = useLoginForm((authenticatedUser) =>
    navigate(
      location.state?.from?.pathname || dashboardPathForRole(authenticatedUser?.role),
      { replace: true },
    ),
  );

  if (user && status === "authenticated") {
    return <Navigate to={redirectPath} replace />;
  }

  return (
    <main className="grid min-h-screen place-items-center bg-page px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-border bg-surface p-7 shadow-soft sm:p-9">
        <Link to="/login" className="mb-8 inline-flex items-center gap-2 font-bold text-main">
          <span className="grid size-10 place-items-center rounded-xl bg-primary text-white">
            <Building2 size={20} />
          </span>
          PGPilot
        </Link>
        <h1 className="text-2xl font-bold text-main">Welcome back</h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Sign in to manage your PGPilot account.
        </p>
        <form className="mt-7 grid gap-5" onSubmit={handleSubmit}>
          <InputField
            id="identifier"
            label="Username, email or phone"
            autoComplete="username"
            error={errors.identifier?.message}
            disabled={isSubmitting}
            {...registerField("identifier", {
              required: "Enter your username, email or phone.",
              setValueAs: (value) => value.trim(),
            })}
          />
          <InputField
            id="password"
            type="password"
            label="Password"
            autoComplete="current-password"
            error={errors.password?.message}
            disabled={isSubmitting}
            {...registerField("password", { required: "Enter your password." })}
          />
          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" fullWidth loading={isSubmitting}>
            Sign in
          </Button>
        </form>
      </section>
    </main>
  );
}

export default LoginPage;
