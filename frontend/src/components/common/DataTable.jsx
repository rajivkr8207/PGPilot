import EmptyState from "./EmptyState.jsx";
import Loader from "./Loader.jsx";

function DataTable({
  columns,
  data,
  rowKey = "id",
  loading = false,
  emptyTitle = "No records found",
  emptyDescription,
  className = "",
}) {
  if (loading) return <Loader className="py-12" />;
  if (!data.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className={`overflow-x-auto rounded-xl border border-border ${className}`}>
      <table className="w-full border-collapse text-left text-sm">
        <thead className="bg-surface-soft text-xs uppercase tracking-wide text-[var(--text-secondary)]">
          <tr>
            {columns.map((column) => (
              <th className="px-4 py-3 font-semibold" key={column.key}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border bg-surface">
          {data.map((row, index) => (
            <tr className="text-main" key={row[rowKey] ?? index}>
              {columns.map((column) => (
                <td className="px-4 py-3" key={column.key}>
                  {column.render ? column.render(row) : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default DataTable;
