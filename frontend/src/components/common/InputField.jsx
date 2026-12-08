function InputField({
  id,
  label,
  error,
  helperText,
  leadingIcon: LeadingIcon,
  className = "",
  ...props
}) {
  const fieldId = id ?? props.name;
  const messageId = `${fieldId}-message`;

  return (
    <div className="grid gap-1.5">
      {label && (
        <label className="text-sm font-medium text-main" htmlFor={fieldId}>
          {label}
        </label>
      )}
      <div className="relative">
        {LeadingIcon && (
          <LeadingIcon
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            size={18}
          />
        )}
        <input
          id={fieldId}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error || helperText ? messageId : undefined}
          className={`min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-main placeholder:text-[var(--text-muted)] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 ${LeadingIcon ? "pl-10" : ""} ${error ? "border-red-500" : ""} ${className}`}
          {...props}
        />
      </div>
      {(error || helperText) && (
        <p
          id={messageId}
          className={`text-xs ${error ? "text-red-600" : "text-[var(--text-secondary)]"}`}
        >
          {error || helperText}
        </p>
      )}
    </div>
  );
}

export default InputField;
