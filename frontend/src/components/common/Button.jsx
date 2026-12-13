import { LoaderCircle } from "lucide-react";

const variants = {
  primary: "bg-primary text-white hover:bg-[var(--primary-hover)] focus-visible:ring-primary",
  secondary: "border border-border bg-surface text-main hover:bg-surface-soft focus-visible:ring-primary",
  danger: "bg-danger-button text-white hover:bg-danger-hover focus-visible:ring-danger",
  ghost: "bg-transparent text-main hover:bg-surface-soft focus-visible:ring-primary",
};

const sizes = {
  sm: "min-h-9 px-3 text-sm",
  md: "min-h-10 px-4 text-sm",
  lg: "min-h-12 px-5 text-base",
};

function Button({
  variant = "primary",
  size = "md",
  type = "button",
  loading = false,
  disabled = false,
  fullWidth = false,
  className = "",
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60 ${variants[variant] ?? variants.primary} ${sizes[size] ?? sizes.md} ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    >
      {loading && <LoaderCircle aria-hidden="true" className="animate-spin" size={17} />}
      {children}
    </button>
  );
}

export default Button;
