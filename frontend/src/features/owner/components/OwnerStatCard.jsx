const iconStyles = {
  blue: "bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300",
  violet: "bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300",
  green: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
  amber: "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
};

function OwnerStatCard({ title, value, note, icon: Icon, tone = "blue" }) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5 shadow-soft">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[var(--text-secondary)]">{title}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-main">{value}</p>
        </div>
        <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${iconStyles[tone]}`}>
          <Icon size={20} strokeWidth={1.8} />
        </span>
      </div>
      <p className="mt-3 text-xs text-[var(--text-secondary)]">{note}</p>
    </article>
  );
}

export default OwnerStatCard;
