function Input({ className = "", ...props }) {
  return (
    <input
      className={`min-h-10 w-full rounded-lg border border-border bg-surface px-3 text-main placeholder:text-[var(--text-muted)] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      {...props}
    />
  );
}

export default Input;
