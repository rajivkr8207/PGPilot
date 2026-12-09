import { useMemo, useState } from "react";
import {
  BedDouble,
  Building2,
  CircleAlert,
  Search,
  Trash2,
  UserRound,
  Wrench,
  X,
} from "lucide-react";
import Button from "../../../components/common/Button.jsx";

const activeTenantStatuses = new Set(["active", "notice_period"]);

const idOf = (value) => String(value?._id || value || "");
const getBedStatus = (bed, tenant) => (
  tenant
    ? "occupied"
    : bed.roomId?.status !== "active" && bed.status === "available"
      ? "unavailable"
      : bed.status
);

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const statusStyles = {
  available: "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
  occupied: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  maintenance: "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
  inactive: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};

function BedDetails({
  bed,
  tenant,
  availableBeds,
  canDelete,
  onDelete,
  onClose,
  onEdit,
  onAssign,
  onTransfer,
  onVacate,
  onStatusChange,
}) {
  if (!bed) return null;
  const markAvailable = !tenant && bed.status === "maintenance";
  const roomUnavailable = bed.roomId?.status !== "active";
  const displayStatus = getBedStatus(bed, tenant);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/55 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="bed-details-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-surface shadow-popover"
      >
        <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">Bed details</p>
            <h2 id="bed-details-title" className="mt-1 text-xl font-bold">Bed {bed.bedNumber}</h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {bed.propertyId?.name || "Property"} · Room {bed.roomId?.roomNumber || "—"} · Floor {bed.roomId?.floorNumber ?? 0}
            </p>
          </div>
          <button type="button" className="grid size-9 place-items-center rounded-lg hover:bg-surface-soft" onClick={onClose} aria-label="Close bed details">
            <X size={18} />
          </button>
        </header>
        <div className="max-h-[calc(90vh-145px)] space-y-5 overflow-y-auto p-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-page p-3">
              <p className="text-xs text-[var(--text-secondary)]">Status</p>
              <span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusStyles[displayStatus] || statusStyles.inactive}`}>{displayStatus}</span>
            </div>
            <div className="rounded-xl border border-border bg-page p-3">
              <p className="text-xs text-[var(--text-secondary)]">Bed type</p>
              <p className="mt-2 font-semibold capitalize">{bed.bedType || "single"}</p>
            </div>
            <div className="rounded-xl border border-border bg-page p-3">
              <p className="text-xs text-[var(--text-secondary)]">Monthly rent</p>
              <p className="mt-2 font-semibold">{currency.format(Number(tenant?.monthlyRent ?? bed.monthlyRent) || 0)}</p>
            </div>
          </div>
          {bed.description && (
            <p className="rounded-xl border border-border bg-page p-4 text-sm text-[var(--text-secondary)]">{bed.description}</p>
          )}
          {tenant ? (
            <section className="rounded-xl border border-border bg-page p-4">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                  <UserRound size={18} />
                </span>
                <div className="min-w-0">
                  <h3 className="font-semibold">{tenant.userId?.name || "Resident"}</h3>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    {tenant.userId?.phone || tenant.userId?.email || "Contact information unavailable"}
                  </p>
                  <p className="mt-1 text-xs capitalize text-[var(--text-secondary)]">
                    {tenant.status.replace("_", " ")} · checked in {new Date(tenant.checkInDate).toLocaleDateString("en-IN")}
                  </p>
                </div>
              </div>
              {tenant.assignmentHistory?.length > 0 && (
                <div className="mt-4 border-t border-border pt-3">
                  <h4 className="text-sm font-semibold">Previous assignments</h4>
                  <ul className="mt-2 grid gap-2">
                    {tenant.assignmentHistory.map((assignment, index) => (
                      <li key={`${idOf(assignment.bedId)}-${assignment.checkOutDate}-${index}`} className="text-xs text-[var(--text-secondary)]">
                        {assignment.propertyId?.name || "Property"} · Room {assignment.roomId?.roomNumber || "—"} · Bed {assignment.bedId?.bedNumber || "—"} · {new Date(assignment.checkInDate).toLocaleDateString("en-IN")} – {new Date(assignment.checkOutDate).toLocaleDateString("en-IN")}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          ) : displayStatus === "occupied" ? (
            <div role="alert" className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              <CircleAlert size={18} className="shrink-0" />
              The bed is marked occupied but no current tenant assignment was returned. Update is blocked until this data is reconciled.
            </div>
          ) : null}
        </div>
        <footer className="flex flex-wrap justify-end gap-2 border-t border-border px-5 py-4">
          {tenant ? (
            <>
              {availableBeds.length > 0 && (
                <Button variant="secondary" onClick={() => onTransfer(tenant, availableBeds)}>Transfer tenant</Button>
              )}
              <Button variant="secondary" onClick={() => onVacate(tenant)}>Vacate bed</Button>
            </>
          ) : bed.status === "available" && !roomUnavailable ? (
            <Button variant="secondary" onClick={() => onAssign(bed)}>Assign tenant</Button>
          ) : null}
          <Button variant="secondary" onClick={() => onEdit(bed, displayStatus === "available" ? { status: "maintenance" } : undefined)}>
            {displayStatus === "available" ? <><Wrench size={14} /> Mark maintenance</> : "Edit bed"}
          </Button>
          {markAvailable && (
            <Button
              onClick={() => {
                if (window.confirm(`Mark Bed ${bed.bedNumber} as available?`)) onStatusChange(bed, "available");
              }}
            >
              Mark available
            </Button>
          )}
          {canDelete && (
            <Button variant="secondary" onClick={() => { onClose(); onDelete(bed); }}>
              <Trash2 size={14} /> Delete bed
            </Button>
          )}
        </footer>
      </section>
    </div>
  );
}

function BedManagementView({
  properties,
  rooms,
  beds,
  tenants,
  canDelete,
  loading,
  error,
  initialRoomId,
  onRefresh,
  onCreate,
  onEdit,
  onStatusChange,
  onAssign,
  onTransfer,
  onVacate,
  onDelete,
}) {
  const initialRoom = rooms.find((room) => idOf(room) === initialRoomId);
  const [propertyOverride, setPropertyOverride] = useState(null);
  const propertyId = propertyOverride ?? (initialRoom ? idOf(initialRoom.propertyId) : "");
  const [roomId, setRoomId] = useState(initialRoomId || "");
  const [floor, setFloor] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedBed, setSelectedBed] = useState(null);
  const occupantByBed = useMemo(() => {
    const map = new Map();
    tenants
      .filter((tenant) => activeTenantStatuses.has(tenant.status))
      .forEach((tenant) => map.set(idOf(tenant.bedId), tenant));
    return map;
  }, [tenants]);

  const propertyBeds = beds.filter((bed) => !propertyId || idOf(bed.propertyId) === propertyId);
  const propertyRooms = rooms.filter((room) => !propertyId || idOf(room.propertyId) === propertyId);
  const roomOptions = propertyRooms.filter((room) => floor === "all" || Number(room.floorNumber || 0) === Number(floor));
  const floors = [...new Set(propertyRooms.map((room) => Number(room.floorNumber) || 0))].sort((a, b) => a - b);
  const filteredBeds = propertyBeds.filter((bed) => {
    const tenant = occupantByBed.get(idOf(bed));
    const status = getBedStatus(bed, tenant);
    if (roomId && idOf(bed.roomId) !== roomId) return false;
    if (floor !== "all" && Number(bed.roomId?.floorNumber || 0) !== Number(floor)) return false;
    if (statusFilter !== "all" && status !== statusFilter) return false;
    const haystack = `${bed.bedNumber} ${bed.roomId?.roomNumber || ""}`.toLowerCase();
    return haystack.includes(search.trim().toLowerCase());
  });
  const allPropertyBeds = propertyBeds;
  const stats = [
    { label: "Total beds", value: allPropertyBeds.length, icon: BedDouble },
    { label: "Occupied", value: allPropertyBeds.filter((bed) => occupantByBed.has(idOf(bed))).length, icon: UserRound },
    { label: "Available", value: allPropertyBeds.filter((bed) => bed.status === "available" && bed.roomId?.status === "active" && !occupantByBed.has(idOf(bed))).length, icon: Building2 },
    { label: "Maintenance", value: allPropertyBeds.filter((bed) => bed.status === "maintenance").length, icon: Wrench },
  ];
  const selectedTenant = selectedBed ? occupantByBed.get(idOf(selectedBed)) : null;
  const hasTenantHistory = (bed) => tenants.some((tenant) => idOf(tenant.bedId) === idOf(bed));
  const availableBeds = allPropertyBeds.filter(
    (bed) => bed._id !== selectedBed?._id && bed.status === "available" && bed.roomId?.status === "active" && !occupantByBed.has(idOf(bed)),
  );

  return (
    <>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <article key={label} className="rounded-2xl border border-border bg-surface p-4 shadow-soft">
            <div className="flex items-center justify-between">
              <p className="text-sm text-[var(--text-secondary)]">{label}</p>
              <Icon size={18} className="text-primary" />
            </div>
            <p className="mt-3 text-2xl font-bold">{value.toLocaleString("en-IN")}</p>
          </article>
        ))}
      </section>

      <section className="rounded-2xl border border-border bg-surface p-4 shadow-soft sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <label className="grid gap-1 text-xs font-medium text-[var(--text-secondary)]">
            Property
            <select className="min-h-10 rounded-lg border border-border bg-surface px-3 text-sm text-main" value={propertyId} onChange={(event) => { setPropertyOverride(event.target.value); setRoomId(""); }}>
              <option value="">All assigned properties</option>
              {properties.map((property) => <option key={property._id} value={property._id}>{property.name}{property.city ? ` · ${property.city}` : ""}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-medium text-[var(--text-secondary)]">
            Floor
            <select className="min-h-10 rounded-lg border border-border bg-surface px-3 text-sm text-main" value={floor} onChange={(event) => { setFloor(event.target.value); setRoomId(""); }}>
              <option value="all">All floors</option>
              {floors.map((item) => <option key={item} value={item}>Floor {item}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-medium text-[var(--text-secondary)]">
            Room
            <select className="min-h-10 rounded-lg border border-border bg-surface px-3 text-sm text-main" value={roomId} onChange={(event) => setRoomId(event.target.value)}>
              <option value="">All rooms</option>
              {roomOptions.map((room) => <option key={room._id} value={room._id}>Room {room.roomNumber} · Floor {room.floorNumber ?? 0}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-medium text-[var(--text-secondary)]">
            Availability
            <select className="min-h-10 rounded-lg border border-border bg-surface px-3 text-sm capitalize text-main" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="all">All statuses</option>
              {["available", "occupied", "maintenance", "inactive"].map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-medium text-[var(--text-secondary)]">
            Search bed
            <span className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input className="min-h-10 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-sm text-main" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Bed or room number" />
            </span>
          </label>
        </div>
      </section>

      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => <div key={item} className="h-52 animate-pulse rounded-2xl border border-border bg-surface" />)}
        </div>
      ) : filteredBeds.length ? (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Beds">
          {filteredBeds.map((bed) => {
            const tenant = occupantByBed.get(idOf(bed));
            const status = getBedStatus(bed, tenant);
            return (
              <article key={bed._id} className="rounded-2xl border border-border bg-surface p-5 shadow-soft transition hover:-translate-y-0.5 hover:shadow-popover">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${status === "occupied" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300" : status === "maintenance" ? "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300" : "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"}`}>
                      {status === "maintenance" ? <Wrench size={19} /> : <BedDouble size={19} />}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-lg font-bold">Bed {bed.bedNumber}</p>
                      <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">{bed.propertyId?.name || "Property"} · Room {bed.roomId?.roomNumber || "—"} · Floor {bed.roomId?.floorNumber ?? 0}</p>
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${statusStyles[status] || statusStyles.inactive}`}>{status}</span>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4 text-sm">
                  <div>
                    <p className="text-xs text-[var(--text-secondary)]">Bed type</p>
                    <p className="mt-1 font-medium capitalize">{bed.bedType || "single"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[var(--text-secondary)]">Monthly rent</p>
                    <p className="mt-1 font-semibold">{currency.format(Number(tenant?.monthlyRent ?? bed.monthlyRent) || 0)}</p>
                  </div>
                </div>
                <div className="mt-4 min-h-10 rounded-lg bg-page px-3 py-2">
                  {tenant ? (
                    <>
                      <p className="truncate text-sm font-medium">{tenant.userId?.name || "Resident"}</p>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">Check-in {new Date(tenant.checkInDate).toLocaleDateString("en-IN")}</p>
                    </>
                  ) : bed.status === "occupied" ? (
                    <p className="text-xs text-amber-800">Occupied status has no matching active tenant</p>
                  ) : bed.description ? (
                    <p className="truncate text-xs text-[var(--text-secondary)]">{bed.description}</p>
                  ) : (
                    <p className="text-xs text-[var(--text-secondary)]">No current tenant</p>
                  )}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setSelectedBed(bed)}>Details</Button>
                  <Button variant="secondary" size="sm" onClick={() => onEdit(bed)}>Edit</Button>
                  {status === "available" && (
                    <Button variant="secondary" size="sm" onClick={() => onAssign(bed)}>Assign tenant</Button>
                  )}
                  {status === "maintenance" && (
                    <Button
                      size="sm"
                      onClick={() => {
                        if (window.confirm(`Mark Bed ${bed.bedNumber} as available?`)) onStatusChange(bed, "available");
                      }}
                    >
                      Mark available
                    </Button>
                  )}
                  {canDelete && !hasTenantHistory(bed) && (
                    <Button variant="secondary" size="sm" onClick={() => onDelete(bed)}>
                      <Trash2 size={14} /> Delete
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <div className="grid min-h-60 place-items-center rounded-2xl border border-dashed border-border bg-surface px-6 text-center">
          <div>
            <CircleAlert className="mx-auto text-[var(--text-muted)]" size={28} />
            <p className="mt-3 font-semibold">No beds match these filters</p>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">Choose another property or add beds to an active room.</p>
            <div className="mt-4 flex justify-center gap-2">
              <Button variant="secondary" onClick={onRefresh}>Refresh</Button>
              <Button onClick={() => onCreate(propertyId ? { propertyId } : {})}>Add bed</Button>
            </div>
          </div>
        </div>
      )}

      {selectedBed && (
        <BedDetails
          bed={selectedBed}
          tenant={selectedTenant}
          availableBeds={availableBeds}
          canDelete={canDelete && !hasTenantHistory(selectedBed)}
          onClose={() => setSelectedBed(null)}
          onEdit={(bed, initialValues) => { setSelectedBed(null); onEdit(bed, initialValues); }}
          onAssign={(bed) => { setSelectedBed(null); onAssign(bed); }}
          onTransfer={(tenant, choices) => { setSelectedBed(null); onTransfer(tenant, choices); }}
          onVacate={(tenant) => { setSelectedBed(null); onVacate(tenant); }}
          onStatusChange={(bed, status) => { setSelectedBed(null); onStatusChange(bed, status); }}
          onDelete={onDelete}
        />
      )}
    </>
  );
}

export default BedManagementView;
