import { ChevronRight, House } from "lucide-react";
import { Link } from "react-router";

function Breadcrumbs({ items = [], className = "" }) {
  return (
    <nav aria-label="Breadcrumb" className={`flex items-center gap-2 text-sm ${className}`}>
      <Link
        to="/"
        aria-label="Home"
        className="text-[var(--text-secondary)] hover:text-primary"
      >
        <House size={16} />
      </Link>
      {items.map((item, index) => {
        const isCurrent = index === items.length - 1;
        return (
          <span className="flex items-center gap-2" key={`${item.label}-${index}`}>
            <ChevronRight aria-hidden="true" className="text-[var(--text-muted)]" size={14} />
            {item.to && !isCurrent ? (
              <Link className="text-[var(--text-secondary)] hover:text-primary" to={item.to}>
                {item.label}
              </Link>
            ) : (
              <span aria-current={isCurrent ? "page" : undefined} className={isCurrent ? "font-medium text-main" : "text-[var(--text-secondary)]"}>
                {item.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export default Breadcrumbs;