import { ArrowUpRight, Building2, MapPin, Users } from "lucide-react";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const rentStatusStyles = {
  paid: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  partially_paid: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  overdue: "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300",
  pending: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
};

function SectionHeading({ title, description, count }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold text-main">{title}</h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{description}</p>
      </div>
      {count !== undefined && (
        <span className="rounded-full bg-surface-soft px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]">
          {count}
        </span>
      )}
    </div>
  );
}

function OwnerDashboardSections({
  properties,
  tenants,
  rents,
  propertyCount,
  tenantCount,
  rentCount,
}) {
  return (
    <>
      <section id="properties" className="scroll-mt-24 rounded-2xl border border-border bg-surface p-5 shadow-soft sm:p-6">
        <SectionHeading
          title="Your properties"
          description="A quick view of your property portfolio."
          count={`${propertyCount} total`}
        />
        {properties.length ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {properties.map((property) => (
              <article key={property._id} className="rounded-xl border border-border bg-page p-4">
                <div className="flex items-start justify-between gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                    <Building2 size={19} />
                  </span>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                    property.status === "active"
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                      : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  }`}>
                    {property.status || "unknown"}
                  </span>
                </div>
                <h3 className="mt-4 truncate font-semibold text-main">{property.name}</h3>
                <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-[var(--text-secondary)]">
                  <MapPin size={14} className="shrink-0" />
                  {[property.city, property.state].filter(Boolean).join(", ") || "Address not provided"}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-[var(--text-secondary)]">
                  <span className="capitalize">{String(property.genderType || "property").replace("_", " ")}</span>
                  <span>{property.totalFloors || 0} floors</span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border px-5 py-10 text-center">
            <Building2 className="mx-auto text-[var(--text-muted)]" size={28} />
            <p className="mt-3 font-medium text-main">No properties yet</p>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">Your properties will appear here once they are added.</p>
          </div>
        )}
      </section>

      <section id="residents" className="scroll-mt-24 rounded-2xl border border-border bg-surface p-5 shadow-soft sm:p-6">
        <SectionHeading
          title="Active residents"
          description="Recently added residents across your properties."
          count={`${tenantCount} active`}
        />
        {tenants.length ? (
          <div className="divide-y divide-border">
            {tenants.map((tenant) => {
              const resident = tenant.userId || {};
              const name = resident.name || "Resident";
              const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
              return (
                <div key={tenant._id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-violet-100 text-xs font-bold text-violet-700 dark:bg-violet-950/50 dark:text-violet-300">
                    {initials || <Users size={16} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-main">{name}</p>
                    <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                      {[tenant.propertyId?.name, tenant.roomId?.roomNumber ? `Room ${tenant.roomId.roomNumber}` : null].filter(Boolean).join(" · ") || resident.phone || "Property details unavailable"}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-main">{currency.format(Number(tenant.monthlyRent) || 0)}<span className="text-xs font-normal text-[var(--text-secondary)]"> / mo</span></span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border px-5 py-10 text-center">
            <Users className="mx-auto text-[var(--text-muted)]" size={28} />
            <p className="mt-3 font-medium text-main">No active residents</p>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">Active resident details will appear here.</p>
          </div>
        )}
      </section>

      <section id="rent" className="scroll-mt-24 rounded-2xl border border-border bg-surface p-5 shadow-soft sm:p-6">
        <SectionHeading
          title="This month's rent"
          description="Latest rent records for the current billing month."
          count={`${rentCount} records`}
        />
        {rents.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-[var(--text-secondary)]">
                  <th className="pb-3 pr-4 font-medium">Resident</th>
                  <th className="pb-3 pr-4 font-medium">Property</th>
                  <th className="pb-3 pr-4 font-medium">Amount</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rents.map((rent) => {
                  const resident = rent.tenantId?.userId || {};
                  const status = rent.status || "pending";
                  return (
                    <tr key={rent._id}>
                      <td className="py-3 pr-4">
                        <span className="block font-medium text-main">{resident.name || "Resident"}</span>
                        <span className="mt-0.5 block text-xs text-[var(--text-secondary)]">{rent.roomId?.roomNumber ? `Room ${rent.roomId.roomNumber}` : "—"}</span>
                      </td>
                      <td className="py-3 pr-4 text-[var(--text-secondary)]">{rent.propertyId?.name || "—"}</td>
                      <td className="py-3 pr-4 font-semibold text-main">{currency.format(Number(rent.rentAmount) || 0)}</td>
                      <td className="py-3">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${rentStatusStyles[status] || rentStatusStyles.pending}`}>
                          {status.replace("_", " ")}
                          <ArrowUpRight size={12} />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border px-5 py-10 text-center">
            <p className="font-medium text-main">No rent records for this month</p>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">When rent records are created, they will show up here.</p>
          </div>
        )}
      </section>
    </>
  );
}

export default OwnerDashboardSections;
