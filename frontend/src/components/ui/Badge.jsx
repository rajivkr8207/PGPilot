const tones = {
  neutral: "bg-surface-soft text-[var(--text-secondary)]",
  primary: "bg-blue-soft text-primary",
  success: "bg-success-soft text-[var(--success)]",
  warning: "bg-warning-soft text-[var(--warning)]",
  danger: "bg-danger-soft text-[var(--danger)]",
};

function Badge({ tone = "neutral", className = "", children, ...props }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${tones[tone] ?? tones.neutral} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}

export default Badge;
