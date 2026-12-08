import { Inbox } from "lucide-react";

function EmptyState({
  icon: Icon = Inbox,
  title = "Nothing here yet",
  description,
  action,
  className = "",
}) {
  return (
    <div className={`grid justify-items-center gap-3 px-6 py-12 text-center ${className}`}>
      <span className="grid size-12 place-items-center rounded-full bg-surface-soft text-[var(--text-secondary)]">
        <Icon aria-hidden="true" size={22} />
      </span>
      <div>
        <h3 className="font-semibold text-main">{title}</h3>
        {description && <p className="mt-1 text-sm text-[var(--text-secondary)]">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export default EmptyState;
