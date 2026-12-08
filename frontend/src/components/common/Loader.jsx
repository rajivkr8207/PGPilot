import { LoaderCircle } from "lucide-react";

function Loader({ label = "Loading", className = "" }) {
  return (
    <div
      className={`flex items-center justify-center gap-2 text-sm text-[var(--text-secondary)] ${className}`}
      role="status"
      aria-live="polite"
    >
      <LoaderCircle aria-hidden="true" className="animate-spin text-primary" size={20} />
      <span>{label}</span>
    </div>
  );
}

export default Loader;
