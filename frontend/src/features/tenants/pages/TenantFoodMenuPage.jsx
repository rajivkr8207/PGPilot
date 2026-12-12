import { Clock3, UtensilsCrossed } from 'lucide-react';
import Badge from '../../../components/ui/Badge.jsx';
import Card from '../../../components/ui/Card.jsx';
import TenantPortalLayout from '../components/TenantPortalLayout.jsx';
import { useTenantPortal } from '../hooks/useTenantPortal.js';
import { titleCase } from '../utils/tenantFormat.js';

const WEEK_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const MEALS = ['breakfast', 'lunch', 'snacks', 'dinner'];

export default function TenantFoodMenuPage() {
  const { menus, myProfile } = useTenantPortal();
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
  const orderedMenus = WEEK_DAYS.map((day) => menus.find((menu) => menu.day === day)).filter(Boolean);

  return (
    <TenantPortalLayout
      title="Weekly food menu"
      subtitle={`Meal schedule for ${myProfile.pgId?.name || 'your PG'}.`}
    >
      {orderedMenus.length === 0 ? (
        <Card className="flex flex-col items-center px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-600 dark:text-amber-400">
            <UtensilsCrossed className="h-5 w-5" />
          </span>
          <h2 className="mt-4 text-base font-semibold text-main">Menu not posted yet</h2>
          <p className="mt-1 max-w-md text-sm text-[var(--text-secondary)]">
            Your PG team has not published an active food menu. Check back later.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {orderedMenus.map((menu) => (
            <Card
              key={menu._id}
              className={`p-5 ${menu.day === today ? 'border-orange-500/50 ring-1 ring-orange-500/10' : ''}`}
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-main">{titleCase(menu.day)}</h2>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {menu.pgId?.name || myProfile.pgId?.name || 'Your PG'}
                  </p>
                </div>
                {menu.day === today && <Badge tone="primary">Today</Badge>}
              </div>
              <div className="space-y-2">
                {MEALS.map((meal) => {
                  const schedule = menu.meals?.[meal] || {};
                  const items = schedule.items || [];
                  return (
                    <div key={meal} className="rounded-xl bg-surface-soft/60 px-3.5 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-xs font-semibold capitalize text-main">{meal}</h3>
                        {(schedule.startTime || schedule.endTime) && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                            <Clock3 className="h-3 w-3" />
                            {schedule.startTime || '—'} – {schedule.endTime || '—'}
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-sm leading-5 text-[var(--text-secondary)]">
                        {items.length > 0 ? items.join(', ') : 'Not posted'}
                      </p>
                    </div>
                  );
                })}
              </div>
              {menu.notes && (
                <p className="mt-3 text-xs leading-5 text-[var(--text-secondary)]">{menu.notes}</p>
              )}
            </Card>
          ))}
        </div>
      )}
    </TenantPortalLayout>
  );
}
