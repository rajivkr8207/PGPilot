import { ChevronDown } from "lucide-react";

function Select({ options, className = "", ...props }) {
  return (
    <div className={`relative ${className}`}>
      <select
        className="min-h-10 w-full appearance-none rounded-lg border border-border bg-surface px-3 pr-9 text-main focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
        size={16}
      />
    </div>
  );
}

export default Select;
