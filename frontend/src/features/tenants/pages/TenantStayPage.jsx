import { BedDouble, Building2, CalendarDays, Mail, MapPin, Phone, UserRound } from 'lucide-react';
import Card from '../../../components/ui/Card.jsx';
import TenantPortalLayout from '../components/TenantPortalLayout.jsx';
import { useTenantPortal } from '../hooks/useTenantPortal.js';
import { formatCurrency, formatDate, titleCase } from '../utils/tenantFormat.js';

function Detail({ label, value, icon: Icon }) {
  return (
    <div className="rounded-xl border border-border bg-surface-soft/50 p-4">
      <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
        {Icon && <Icon className="h-3.5 w-3.5" />}
        {label}
      </div>
      <p className="mt-2 break-words text-sm font-semibold text-main">{value || '—'}</p>
    </div>
  );
}

export default function TenantStayPage() {
  const { myProfile } = useTenantPortal();
  const resident = myProfile.userId || {};
  const owner = myProfile.ownerId || {};
  const room = myProfile.roomId || {};
  const bed = myProfile.bedId || {};
  const pg = myProfile.pgId || {};

  return (
    <TenantPortalLayout
      title="My stay"
      subtitle="Your room assignment, stay dates, and the contact details on your resident profile."
    >
      <div className="space-y-5">
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-r from-orange-500/10 via-amber-500/5 to-transparent p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-orange-600 dark:text-amber-400">
                  Assigned residence
                </p>
                <h2 className="mt-2 text-2xl font-bold text-main">{pg.name || 'Your PG'}</h2>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-[var(--text-secondary)]">
                  <MapPin className="h-4 w-4" />
                  {pg.address?.city || 'Address not available'}
                </p>
              </div>
              <span className="rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-main shadow-sm">
                {titleCase(myProfile.status)}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4 sm:p-6">
            <Detail label="Room" value={room.roomNumber ? `Room ${room.roomNumber}` : '—'} icon={Building2} />
            <Detail label="Bed" value={bed.bedNumber ? `Bed ${bed.bedNumber}` : '—'} icon={BedDouble} />
            <Detail label="Monthly rent" value={formatCurrency(myProfile.monthlyRent)} icon={CalendarDays} />
            <Detail label="Tenant code" value={myProfile.tenantCode} icon={UserRound} />
          </div>
        </Card>

        <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card className="p-5 sm:p-6">
            <h2 className="mb-4 text-base font-semibold text-main">Stay details</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Detail label="Check-in date" value={formatDate(myProfile.checkInDate)} icon={CalendarDays} />
              <Detail
                label="Expected checkout"
                value={formatDate(myProfile.expectedCheckOutDate)}
                icon={CalendarDays}
              />
              <Detail label="Occupation" value={myProfile.occupation} icon={UserRound} />
              <Detail label="Father's name" value={myProfile.fatherName} icon={UserRound} />
              <div className="sm:col-span-2">
                <Detail label="Permanent address" value={myProfile.permanentAddress} icon={MapPin} />
              </div>
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="mb-4 text-base font-semibold text-main">Contact information</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Detail label="Name" value={resident.name} icon={UserRound} />
              <Detail label="Phone" value={resident.phone} icon={Phone} />
              <div className="sm:col-span-2">
                <Detail label="Email" value={resident.email} icon={Mail} />
              </div>
              <Detail label="Emergency contact" value={myProfile.emergencyContact?.name} icon={UserRound} />
              <Detail label="Emergency phone" value={myProfile.emergencyContact?.phone} icon={Phone} />
              <div className="sm:col-span-2">
                <Detail label="PG contact" value={owner.phone} icon={Phone} />
              </div>
            </div>
          </Card>
        </section>
      </div>
    </TenantPortalLayout>
  );
}
