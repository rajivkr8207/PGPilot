import { useState } from "react";
import {
  BedDouble,
  Building2,
  CircleAlert,
  DoorOpen,
  Search,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import Button from "../../../components/common/Button.jsx";

const activeTenantStatuses = new Set(["active", "notice_period"]);

const idOf = (value) => String(value?._id || value || "");
const getBedStatus = (bed, tenant, room) => (
  tenant
    ? "occupied"
    : room.status !== "active" && bed.status === "available"
      ? "unavailable"
      : bed.status
);

const statusStyles = {
  active: "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
  maintenance: "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
  inactive: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  available: "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
  occupied: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
};

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function getRoomMetrics(room, beds, tenants) {
  const roomBeds = beds.filter((bed) => idOf(bed.roomId) === idOf(room));
  const roomBedIds = new Set(roomBeds.map((bed) => idOf(bed)));
  const occupiedBedIds = new Set(
    tenants
      .filter((tenant) => activeTenantStatuses.has(tenant.status) && roomBedIds.has(idOf(tenant.bedId)))
      .map((tenant) => idOf(tenant.bedId)),
  );
  const occupiedCount = occupiedBedIds.size;
  const availableCount = room.status === "active"
    ? roomBeds.filter((bed) => bed.status === "available" && !occupiedBedIds.has(idOf(bed))).length
    : 0;
  const occupancy = roomBeds.length
    ? Math.min(100, Math.round((occupiedCount / roomBeds.length) * 100))
    : 0;
  return { beds: roomBeds, occupiedBedIds, occupiedCount, availableCount, occupancy };
}

function RoomDetails({ room, metrics, tenants, canDelete, onClose, onEdit, onAddBed, onViewBeds, onStatusChange, onDelete }) {
  if (!room) return null;
  const roomTenants = tenants.filter(
    (tenant) => activeTenantStatuses.has(tenant.status) && metrics.occupiedBedIds.has(idOf(tenant.bedId)),
  );
  const canStartMaintenance = room.status === "active" && metrics.occupiedCount === 0;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/55 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="room-details-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-surface shadow-popover"
      >
        <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">Room details</p>
            <h2 id="room-details-title" className="mt-1 text-xl font-bold">Room {room.roomNumber}</h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {room.propertyId?.name || "Property"} · Floor {room.floorNumber ?? 0}
            </p>
          </div>
          <button type="button" className="grid size-9 place-items-center rounded-lg hover:bg-surface-soft" onClick={onClose} aria-label="Close room details">
            <X size={18} />
          </button>
        </header>
        <div className="max-h-[calc(90vh-145px)] space-y-5 overflow-y-auto p-5">
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ["Beds", metrics.beds.length],
              ["Occupied", metrics.occupiedCount],
              ["Available", metrics.availableCount],
            ].map(([label, count]) => (
              <div key={label} className="rounded-xl border border-border bg-page p-3">
                <p className="text-xs text-[var(--text-secondary)]">{label}</p>
                <p className="mt-1 text-xl font-bold">{count}</p>
              </div>
            ))}
          </div>
          {(room.description || room.amenities?.length > 0) && (
            <section>
              {room.description && <p className="text-sm text-[var(--text-secondary)]">{room.description}</p>}
              {!!room.amenities?.length && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {room.amenities.map((amenity) => (
                    <span key={amenity} className="rounded-full bg-surface-soft px-3 py-1 text-xs text-main">{amenity}</span>
                  ))}
                </div>
              )}
            </section>
          )}
          <section>
            <h3 className="mb-3 font-semibold">Bed layout</h3>
            {metrics.beds.length ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {metrics.beds.map((bed) => {
                  const tenant = roomTenants.find((item) => idOf(item.bedId) === idOf(bed));
                  const status = getBedStatus(bed, tenant, room);
                  return (
                    <article key={bed._id} className="rounded-xl border border-border bg-page p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold">Bed {bed.bedNumber}</p>
                          <p className="mt-1 text-xs capitalize text-[var(--text-secondary)]">{bed.bedType || "single"} · {currency.format(Number(bed.monthlyRent) || 0)} / month</p>
                        </div>
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${statusStyles[status] || statusStyles.inactive}`}>
                          {status}
                        </span>
                      </div>
                      {tenant && (
                        <p className="mt-3 text-sm text-[var(--text-secondary)]">
                          {tenant.userId?.name || "Resident"} · checked in {new Date(tenant.checkInDate).toLocaleDateString("en-IN")}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-[var(--text-secondary)]">
                No beds have been added to this room yet.
              </p>
            )}
          </section>
        </div>
        <footer className="flex flex-wrap justify-end gap-2 border-t border-border px-5 py-4">
          <Button variant="secondary" onClick={() => onEdit(room)}>Edit room</Button>
          {room.status === "active" && (
            <Button variant="secondary" onClick={() => onAddBed(room)}>Add bed</Button>
          )}
          <Button variant="secondary" onClick={() => onViewBeds(room)}>View beds</Button>
          {canDelete && (
            <Button variant="secondary" onClick={() => { onClose(); onDelete(room); }}>
              <Trash2 size={14} /> Delete room
            </Button>
          )}
          {canStartMaintenance && (
            <Button
              variant="secondary"
              onClick={() => {
                if (window.confirm(`Mark Room ${room.roomNumber} for maintenance?`)) {
                  onStatusChange(room, "maintenance");
                }
              }}
            >
              Mark maintenance
            </Button>
          )}
          {room.status === "maintenance" && (
            <Button
              onClick={() => {
                if (window.confirm(`Mark Room ${room.roomNumber} as active?`)) {
                  onStatusChange(room, "active");
                }
              }}
            >
              Mark active
            </Button>
          )}
        </footer>
      </section>
    </div>
  );
}

function RoomManagementView({
  properties,
  rooms,
  beds,
  tenants,
  canDelete,
  loading,
  error,
  onRefresh,
  onCreate,
  onEdit,
  onStatusChange,
  onCreateBed,
  onViewBeds,
  onDelete,
}) {
  const [propertyId, setPropertyId] = useState("");
  const [floor, setFloor] = useState("all");
  const [occupancyFilter, setOccupancyFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedRoom, setSelectedRoom] = useState(null);
  const propertyRooms = rooms.filter((room) => !propertyId || idOf(room.propertyId) === propertyId);
  const floors = [...new Set(propertyRooms.map((room) => Number(room.floorNumber) || 0))].sort((a, b) => a - b);
  const roomRows = propertyRooms.map((room) => ({ room, metrics: getRoomMetrics(room, beds, tenants) }));
  const filteredRows = roomRows.filter(({ room, metrics }) => {
    if (floor !== "all" && Number(room.floorNumber || 0) !== Number(floor)) return false;
    if (statusFilter !== "all" && room.status !== statusFilter) return false;
    if (occupancyFilter === "vacant" && metrics.occupiedCount > 0) return false;
    if (occupancyFilter === "partial" && !(metrics.occupiedCount > 0 && metrics.occupiedCount < metrics.beds.length)) return false;
    if (occupancyFilter === "full" && !(metrics.beds.length > 0 && metrics.occupiedCount >= metrics.beds.length)) return false;
    if (!room.roomNumber?.toLowerCase().includes(search.trim().toLowerCase())) return false;
    return true;
  });
  const selectedMetrics = selectedRoom ? getRoomMetrics(selectedRoom, beds, tenants) : null;
  const summary = [
    { label: "Total rooms", value: propertyRooms.length, icon: Building2 },
    { label: "Fully occupied", value: roomRows.filter(({ metrics }) => metrics.beds.length > 0 && metrics.occupiedCount >= metrics.beds.length).length, icon: DoorOpen },
    { label: "Partially occupied", value: roomRows.filter(({ metrics }) => metrics.occupiedCount > 0 && metrics.occupiedCount < metrics.beds.length).length, icon: BedDouble },
    { label: "Vacant rooms", value: roomRows.filter(({ metrics }) => metrics.occupiedCount === 0).length, icon: DoorOpen },
    { label: "Maintenance", value: propertyRooms.filter((room) => room.status === "maintenance").length, icon: Wrench },
  ];

  return (
    <>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {summary.map(({ label, value, icon: Icon }) => (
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
            <select className="min-h-10 rounded-lg border border-border bg-surface px-3 text-sm text-main" value={propertyId} onChange={(event) => { setPropertyId(event.target.value); setFloor("all"); }}>
              <option value="">All assigned properties</option>
              {properties.map((property) => <option key={property._id} value={property._id}>{property.name}{property.city ? ` · ${property.city}` : ""}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-medium text-[var(--text-secondary)]">
            Floor
            <select className="min-h-10 rounded-lg border border-border bg-surface px-3 text-sm text-main" value={floor} onChange={(event) => setFloor(event.target.value)}>
              <option value="all">All floors</option>
              {floors.map((item) => <option key={item} value={item}>Floor {item}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-medium text-[var(--text-secondary)]">
            Occupancy
            <select className="min-h-10 rounded-lg border border-border bg-surface px-3 text-sm capitalize text-main" value={occupancyFilter} onChange={(event) => setOccupancyFilter(event.target.value)}>
              <option value="all">All occupancy</option>
              <option value="vacant">Vacant</option>
              <option value="partial">Partially occupied</option>
              <option value="full">Fully occupied</option>
            </select>
          </label>
          <label className="grid gap-1 text-xs font-medium text-[var(--text-secondary)]">
            Room status
            <select className="min-h-10 rounded-lg border border-border bg-surface px-3 text-sm capitalize text-main" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="all">All statuses</option>
              {["active", "maintenance", "inactive"].map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-medium text-[var(--text-secondary)]">
            Search room
            <span className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input className="min-h-10 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-sm text-main" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Room number" />
            </span>
          </label>
        </div>
      </section>

      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => <div key={item} className="h-52 animate-pulse rounded-2xl border border-border bg-surface" />)}
        </div>
      ) : filteredRows.length ? (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Rooms">
          {filteredRows.map(({ room, metrics }) => (
            <article key={room._id} className="rounded-2xl border border-border bg-surface p-5 shadow-soft transition hover:-translate-y-0.5 hover:shadow-popover">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[var(--text-secondary)]">{room.propertyId?.name || "Property"} · Floor {room.floorNumber ?? 0}</p>
                  <h2 className="mt-1 text-xl font-bold">Room {room.roomNumber}</h2>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${statusStyles[room.status] || statusStyles.inactive}`}>{String(room.status || "inactive").replace("_", " ")}</span>
              </div>
              <div className="mt-5 flex items-center justify-between text-sm">
                <span className="text-[var(--text-secondary)]">{metrics.occupiedCount} / {metrics.beds.length} beds occupied</span>
                <span className="font-semibold">{metrics.availableCount} available</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-soft">
                <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${metrics.occupancy}%` }} />
              </div>
              <p className="mt-2 text-right text-xs text-[var(--text-secondary)]">{metrics.occupancy}% occupied</p>
              {!!room.amenities?.length && <p className="mt-3 truncate text-xs text-[var(--text-secondary)]">{room.amenities.join(" · ")}</p>}
              <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
                <Button variant="secondary" size="sm" onClick={() => setSelectedRoom(room)}>Details</Button>
                <Button variant="secondary" size="sm" onClick={() => onEdit(room)}>Edit</Button>
                <Button variant="secondary" size="sm" onClick={() => onViewBeds(room)}>View beds</Button>
                {canDelete && (
                  <Button variant="secondary" size="sm" onClick={() => onDelete(room)}>
                    <Trash2 size={14} /> Delete
                  </Button>
                )}
                {room.status === "active" && (
                  <Button variant="secondary" size="sm" onClick={() => onCreateBed(room)}>Add bed</Button>
                )}
                {room.status === "active" && metrics.occupiedCount === 0 && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      if (window.confirm(`Mark Room ${room.roomNumber} for maintenance?`)) onStatusChange(room, "maintenance");
                    }}
                  >
                    <Wrench size={14} /> Maintenance
                  </Button>
                )}
                {room.status === "maintenance" && (
                  <Button size="sm" onClick={() => onStatusChange(room, "active")}>Mark active</Button>
                )}
              </div>
            </article>
          ))}
        </section>
      ) : (
        <div className="grid min-h-60 place-items-center rounded-2xl border border-dashed border-border bg-surface px-6 text-center">
          <div>
            <CircleAlert className="mx-auto text-[var(--text-muted)]" size={28} />
            <p className="mt-3 font-semibold">No rooms match these filters</p>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">Adjust the filters or add a room to this property.</p>
            <div className="mt-4 flex justify-center gap-2">
              <Button variant="secondary" onClick={onRefresh}>Refresh</Button>
              <Button onClick={() => onCreate(propertyId ? { propertyId } : {})}>Add room</Button>
            </div>
          </div>
        </div>
      )}

      {selectedRoom && selectedMetrics && (
        <RoomDetails
          room={selectedRoom}
          metrics={selectedMetrics}
          tenants={tenants}
          canDelete={canDelete}
          onClose={() => setSelectedRoom(null)}
          onEdit={(room) => { setSelectedRoom(null); onEdit(room); }}
          onAddBed={(room) => { setSelectedRoom(null); onCreateBed(room); }}
          onViewBeds={(room) => { setSelectedRoom(null); onViewBeds(room); }}
          onStatusChange={(room, status) => { setSelectedRoom(null); onStatusChange(room, status); }}
          onDelete={onDelete}
        />
      )}
    </>
  );
}

export default RoomManagementView;
