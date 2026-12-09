import { Pencil, Trash2, Zap } from "lucide-react";
import Button from "../../../components/common/Button.jsx";
import { resourceActions } from "../managementConfig.js";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const getRecordText = (resource, record) => {
  const propertyName = record.propertyId?.name || "Property";
  switch (resource) {
    case "managers":
      return {
        title: record.managerId?.name || "Manager",
        description: `${propertyName} · ${record.managerId?.email || record.managerId?.phone || "No contact"}`,
        detail: `Assigned ${record.startDate ? new Date(record.startDate).toLocaleDateString("en-IN") : "date unavailable"}`,
        status: record.status,
      };
    case "properties":
      return {
        title: record.name || "Property",
        description: [record.city, record.state].filter(Boolean).join(", ") || record.address || "No address",
        detail: `${record.totalFloors || 0} floors · ${String(record.genderType || "property").replace("_", " ")}`,
        status: record.status,
      };
    case "rooms":
      return {
        title: `Room ${record.roomNumber || ""}`,
        description: `${propertyName} · Floor ${record.floorNumber ?? 0}`,
        detail: (record.amenities || []).join(", ") || record.description || "No room details",
        status: record.status,
      };
    case "beds":
      return {
        title: `Bed ${record.bedNumber || ""}`,
        description: `${propertyName} · Room ${record.roomId?.roomNumber || "—"}`,
        detail: `${record.bedType || "single"} · ${currency.format(Number(record.monthlyRent) || 0)} / month`,
        status: record.status,
      };
    case "tenants":
      return {
        title: record.userId?.name || record.tenantCode || "Tenant",
        description: `${propertyName} · Room ${record.roomId?.roomNumber || "—"}`,
        detail: `${record.userId?.email || record.userId?.phone || "No contact"} · ${currency.format(Number(record.monthlyRent) || 0)} / month`,
        status: record.status,
      };
    case "rents":
      return {
        title: record.tenantId?.userId?.name || "Tenant",
        description: `${propertyName} · ${record.billingMonth}/${record.billingYear}`,
        detail: `${currency.format(Number(record.paidAmount) || 0)} paid of ${currency.format(Number(record.rentAmount) || 0)}`,
        status: record.status,
      };
    case "deposits":
      return {
        title: record.tenantId?.userId?.name || "Tenant",
        description: `${propertyName} · ${record.tenantId?.tenantCode || "Deposit"}`,
        detail: `${currency.format(Number(record.paidAmount) || 0)} received of ${currency.format(Number(record.totalAmount) || 0)}`,
        status: record.status,
      };
    case "meter-readings":
      return {
        title: `${record.propertyId?.name || propertyName} · Room ${record.roomId?.roomNumber || "—"}`,
        description: `Recorded ${record.readingDate ? new Date(record.readingDate).toLocaleDateString("en-IN") : "date unavailable"}`,
        detail: `${record.previousReading ?? 0} → ${record.currentReading ?? 0} units · ${record.unitsConsumed ?? 0} consumed`,
      };
    case "electric-bills":
      return {
        title: record.tenantId?.userId?.name || `Bill ${record.billingMonth}/${record.billingYear}`,
        description: `${propertyName} · ${record.billingMonth}/${record.billingYear}`,
        detail: `${record.unitsConsumed ?? 0} units · ${currency.format(Number(record.totalAmount) || 0)}`,
        status: record.status,
      };
    case "payments":
      return {
        title: record.tenantId?.userId?.name || "Tenant",
        description: `${propertyName} · ${record.paymentType || "payment"}`,
        detail: `${currency.format(Number(record.amount) || 0)} · ${record.paymentMethod || "method unavailable"}`,
        status: record.status,
      };
    case "complaints":
      return {
        title: record.title || "Complaint",
        description: `${record.tenantId?.userId?.name || "Resident"} · ${propertyName}`,
        detail: `${record.category || "other"} · ${record.priority || "medium"} priority`,
        status: record.status,
      };
    case "food-menus":
      return {
        title: `${String(record.day || "day").slice(0, 1).toUpperCase()}${String(record.day || "").slice(1)} menu`,
        description: `${propertyName} · ${record.isActive ? "Published" : "Inactive"}`,
        detail: ["breakfast", "lunch", "snacks", "dinner"]
          .map((meal) => record.meals?.[meal]?.items?.join(", "))
          .filter(Boolean)
          .join(" · ") || "No menu items",
        status: record.isActive ? "active" : "inactive",
      };
    default:
      return { title: "Record", description: "", detail: "" };
  }
};

function ResourceTable({
  resource,
  role,
  records,
  pagination,
  loading,
  saving,
  error,
  onPageChange,
  onEdit,
  onDelete,
  onStatusChange,
  onCancelBill,
  onRecordAction,
}) {
  const actions = resourceActions[resource] || {};
  const canDelete = actions.canDelete || (actions.canDeleteOwnerOnly && role === "pgowner");

  if (loading && records.length === 0) {
    return (
      <div className="grid min-h-56 place-items-center rounded-2xl border border-border bg-surface text-sm text-[var(--text-secondary)]">
        Loading management records...
      </div>
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-soft">
      {error && <p className="border-b border-red-200 bg-red-50 px-5 py-3 text-sm text-red-700" role="alert">{error}</p>}
      <div className="divide-y divide-border">
        {records.map((record) => {
          const text = getRecordText(resource, record);
          const currentStatus = resource === "food-menus" ? (record.isActive ? "active" : "inactive") : record.status;
          return (
            <article key={record._id} className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
              <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                <Zap size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate font-semibold text-main">{text.title}</h3>
                  {text.status && (
                    <span className="rounded-full bg-surface-soft px-2.5 py-1 text-[11px] font-semibold capitalize text-[var(--text-secondary)]">
                      {String(text.status).replace("_", " ")}
                    </span>
                  )}
                </div>
                <p className="mt-1 truncate text-sm text-[var(--text-secondary)]">{text.description}</p>
                <p className="mt-1 truncate text-xs text-[var(--text-muted)]">{text.detail}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                {actions.statusChoices && (
                  <select
                    className="min-h-9 rounded-lg border border-border bg-surface px-2 text-xs capitalize text-main"
                    value={currentStatus || ""}
                    onChange={(event) => onStatusChange(record, event.target.value)}
                    disabled={saving}
                    aria-label={`Update status for ${text.title}`}
                  >
                    {actions.statusChoices.map((status) => (
                      <option key={status} value={status}>{status.replace("_", " ")}</option>
                    ))}
                  </select>
                )}
                {resource === "food-menus" && (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={saving}
                    onClick={() => onStatusChange(record, currentStatus === "active" ? "inactive" : "active")}
                  >
                    {currentStatus === "active" ? "Unpublish" : "Publish"}
                  </Button>
                )}
                {actions.canCancel && record.status !== "cancelled" && (
                  <Button variant="secondary" size="sm" disabled={saving} onClick={() => onCancelBill(record)}>
                    Cancel bill
                  </Button>
                )}
                {resource === "rents" && record.status !== "paid" && record.status !== "cancelled" && (
                  <Button variant="secondary" size="sm" disabled={saving} onClick={() => onRecordAction(record, "rent-payment")}>
                    Record payment
                  </Button>
                )}
                {resource === "deposits" && record.status === "pending" && (
                  <Button variant="secondary" size="sm" disabled={saving} onClick={() => onRecordAction(record, "deposit-payment")}>
                    Add payment
                  </Button>
                )}
                {resource === "deposits" && record.status === "held" && record.tenantId?.status === "vacated" && (
                  <>
                    <Button variant="secondary" size="sm" disabled={saving} onClick={() => onRecordAction(record, "deposit-settle")}>
                      Settle
                    </Button>
                  </>
                )}
                {actions.canEdit && (
                  <Button variant="secondary" size="sm" disabled={saving} onClick={() => onEdit(record)}>
                    <Pencil size={14} /> Edit
                  </Button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    className="grid size-9 place-items-center rounded-lg border border-border text-red-600 hover:bg-red-50 disabled:opacity-50"
                    onClick={() => onDelete(record)}
                    disabled={saving}
                    aria-label={`Delete ${text.title}`}
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            </article>
          );
        })}
        {!records.length && (
          <div className="grid min-h-56 place-items-center px-6 text-center">
            <div>
              <p className="font-semibold text-main">No records yet</p>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">Create your first {resource.replace("-", " ")} record to get started.</p>
            </div>
          </div>
        )}
      </div>
      <footer className="flex flex-col gap-3 border-t border-border px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs text-[var(--text-secondary)]">
          {pagination.total
            ? `Page ${pagination.page} of ${pagination.totalPages} · ${pagination.total} total`
            : "No records"}
        </span>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={pagination.page <= 1 || loading}
            onClick={() => onPageChange(pagination.page - 1)}
          >
            Previous
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={!pagination.totalPages || pagination.page >= pagination.totalPages || loading}
            onClick={() => onPageChange(pagination.page + 1)}
          >
            Next
          </Button>
        </div>
      </footer>
    </section>
  );
}

export default ResourceTable;
