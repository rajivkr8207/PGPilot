import { ChevronLeft, ChevronRight } from "lucide-react";

function Pagination({ page, totalPages, onPageChange, className = "" }) {
  if (totalPages <= 1) return null;

  const changePage = (nextPage) => {
    if (nextPage >= 1 && nextPage <= totalPages && nextPage !== page) {
      onPageChange(nextPage);
    }
  };

  return (
    <nav
      aria-label="Pagination"
      className={`flex items-center justify-center gap-2 ${className}`}
    >
      <button
        type="button"
        onClick={() => changePage(page - 1)}
        disabled={page <= 1}
        aria-label="Go to previous page"
        className="grid size-9 place-items-center rounded-lg border border-border bg-surface text-main hover:bg-surface-soft disabled:opacity-50"
      >
        <ChevronLeft size={17} />
      </button>
      <span className="px-2 text-sm text-[var(--text-secondary)]" aria-live="polite">
        Page {page} of {totalPages}
      </span>
      <button
        type="button"
        onClick={() => changePage(page + 1)}
        disabled={page >= totalPages}
        aria-label="Go to next page"
        className="grid size-9 place-items-center rounded-lg border border-border bg-surface text-main hover:bg-surface-soft disabled:opacity-50"
      >
        <ChevronRight size={17} />
      </button>
    </nav>
  );
}

export default Pagination;
