import { X } from "lucide-react";

function MobileSidebar({ open, onClose, children, label = "Navigation" }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 md:hidden">
      <button
        type="button"
        className="absolute inset-0 bg-slate-950/50"
        onClick={onClose}
        aria-label="Close navigation"
      />
      <aside
        className="relative z-10 h-full w-[min(20rem,85vw)] overflow-y-auto border-r border-border bg-surface p-4 shadow-popover"
        aria-label={label}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation"
          className="mb-3 ml-auto grid size-9 place-items-center rounded-lg hover:bg-surface-soft"
        >
          <X size={18} />
        </button>
        {children}
      </aside>
    </div>
  );
}

export default MobileSidebar;
