import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import Button from "../../../components/common/Button.jsx";

function ManagementTable({
  columns,
  rows,
  rowKey,
  loading,
  error,
  pagination,
  onPageChange,
  onRetry,
  emptyTitle,
}) {
  if (loading && rows.length === 0) {
    return (
      <div className="grid min-h-64 place-items-center rounded-xl border border-border bg-surface text-sm text-[var(--text-secondary)]">
        <span className="flex items-center gap-2"><RefreshCw className="animate-spin" size={17} /> Loading records…</span>
      </div>
    );
  }

  if (error && rows.length === 0) {
    return (
      <div className="grid min-h-64 place-items-center rounded-xl border border-border bg-surface p-6 text-center">
        <div>
          <p className="font-semibold text-main">Couldn’t load records</p>
          <p className="mt-1 max-w-md text-sm text-[var(--text-secondary)]">{error}</p>
          <Button className="mt-4" variant="secondary" onClick={onRetry}>Try again</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-soft">
      {error && (
        <p className="border-b border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300" role="alert">
          {error}
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead className="bg-surface-soft/70 text-xs uppercase tracking-wide text-[var(--text-secondary)]">
            <tr>{columns.map((column) => <th className="px-5 py-3.5 font-semibold" key={column.key}>{column.label}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr key={rowKey(row)} className="transition-colors hover:bg-surface-hover">
                {columns.map((column) => (
                  <td className="px-5 py-4 align-middle text-main" key={column.key}>
                    {column.render ? column.render(row) : row[column.key] || "—"}
                  </td>
                ))}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td className="px-5 py-14 text-center" colSpan={columns.length}>
                  <p className="font-semibold text-main">{emptyTitle || "No records found"}</p>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">Try another search or add your first owner.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="flex flex-col gap-3 border-t border-border px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs text-[var(--text-secondary)]">
          {pagination.total ? `Page ${pagination.page} of ${pagination.totalPages} · ${pagination.total} total` : "No records"}
        </span>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={pagination.page <= 1 || loading}
            onClick={() => onPageChange(pagination.page - 1)}
          >
            <ChevronLeft size={16} /> Previous
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={!pagination.totalPages || pagination.page >= pagination.totalPages || loading}
            onClick={() => onPageChange(pagination.page + 1)}
          >
            Next <ChevronRight size={16} />
          </Button>
        </div>
      </div>
    </div>
  );
}

export default ManagementTable;
