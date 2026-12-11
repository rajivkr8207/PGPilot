import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '../../../components/common/Button.jsx';
import InputField from '../../../components/common/InputField.jsx';
import Loader from '../../../components/common/Loader.jsx';
import Badge from '../../../components/ui/Badge.jsx';
import Card from '../../../components/ui/Card.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import OperationsLayout from '../../shared/components/OperationsLayout.jsx';
import { useFoodMenu } from '../hooks/useFoodMenu.js';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const splitItems = (text) =>
  String(text || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

export default function FoodMenuPage() {
  const { menus, pgs, loading, actionLoading, error, loadMenus, saveMenu, deleteMenu } =
    useFoodMenu();
  const [pgId, setPgId] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const { register, handleSubmit, reset } = useForm();

  useEffect(() => {
    loadMenus({ limit: 50, ...(pgId ? { pgId } : {}) });
  }, [loadMenus, pgId]);

  const openCreate = () => {
    setEditing(null);
    reset({
      pgId: pgId || pgs[0]?._id || '',
      day: 'monday',
      breakfast: 'Poha, Tea',
      lunch: 'Dal, Rice, Roti, Sabzi',
      snacks: 'Biscuits, Coffee',
      dinner: 'Paneer Curry, Roti, Rice',
    });
    setModalOpen(true);
  };

  const openEdit = (menu) => {
    setEditing(menu);
    reset({
      pgId: menu.pgId?._id || menu.pgId,
      day: menu.day,
      breakfast: (menu.meals?.breakfast?.items || []).join(', '),
      lunch: (menu.meals?.lunch?.items || []).join(', '),
      snacks: (menu.meals?.snacks?.items || []).join(', '),
      dinner: (menu.meals?.dinner?.items || []).join(', '),
    });
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    const payload = {
      ...(editing ? {} : { pgId: values.pgId }),
      day: values.day,
      meals: {
        breakfast: { items: splitItems(values.breakfast) },
        lunch: { items: splitItems(values.lunch) },
        snacks: { items: splitItems(values.snacks) },
        dinner: { items: splitItems(values.dinner) },
      },
      isActive: true,
    };
    try {
      await saveMenu(editing?._id, payload);
      toast.success(editing ? 'Food menu updated' : 'Food menu created');
      setModalOpen(false);
    } catch (errMsg) {
      toast.error(typeof errMsg === 'string' ? errMsg : 'Failed to save menu');
    }
  };

  const handleDelete = async (menuId) => {
    try {
      await deleteMenu(menuId);
      toast.success('Menu deleted');
    } catch (errMsg) {
      toast.error(typeof errMsg === 'string' ? errMsg : 'Failed to delete menu');
    }
  };

  return (
    <OperationsLayout
      title="Weekly Food Menu"
      subtitle="Manage daily breakfast, lunch, snacks, and dinner schedules per PG."
      actions={
        <Button
          onClick={openCreate}
          className="bg-gradient-to-r from-orange-500 to-amber-500 text-white hover:brightness-110"
        >
          <Plus className="h-4 w-4" />
          Add Day Menu
        </Button>
      }
    >
      <div className="mb-5 flex items-center justify-between gap-3">
        <select
          value={pgId}
          onChange={(e) => setPgId(e.target.value)}
          className="min-h-10 rounded-lg border border-border bg-surface px-3 text-sm text-main"
        >
          <option value="">All PGs</option>
          {pgs.map((pg) => (
            <option key={pg._id} value={pg._id}>
              {pg.name} ({pg.pgCode})
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400"
        >
          {error}
        </div>
      )}

      {loading ? (
        <Loader className="py-16" label="Loading food menus..." />
      ) : menus.length === 0 ? (
        <Card className="p-10 text-center text-sm text-[var(--text-secondary)]">
          No food menus created yet. Click &quot;Add Day Menu&quot; to set up meals.
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {menus.map((menu) => (
            <Card key={menu._id} className="p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold capitalize text-main">{menu.day}</h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {menu.pgId?.name || 'PG'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge tone={menu.isActive ? 'success' : 'neutral'}>
                    {menu.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                  <Button variant="secondary" size="sm" onClick={() => openEdit(menu)}>
                    <Edit2 className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => handleDelete(menu._id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <div className="mt-4 space-y-2 text-xs">
                {['breakfast', 'lunch', 'snacks', 'dinner'].map((meal) => (
                  <div key={meal} className="rounded-lg bg-surface-soft/60 px-3 py-2">
                    <span className="font-semibold capitalize text-main">{meal}: </span>
                    <span className="text-[var(--text-secondary)]">
                      {(menu.meals?.[meal]?.items || []).join(', ') || '—'}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.day} Menu` : 'Add Food Menu'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
          {!editing && (
            <div className="grid gap-1.5">
              <label className="text-sm font-medium text-main" htmlFor="menu-pg">
                PG
              </label>
              <select
                id="menu-pg"
                className="min-h-11 rounded-lg border border-border bg-surface px-3 text-sm text-main"
                {...register('pgId', { required: true })}
              >
                {pgs.map((pg) => (
                  <option key={pg._id} value={pg._id}>
                    {pg.name} ({pg.pgCode})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid gap-1.5">
            <label className="text-sm font-medium text-main" htmlFor="menu-day">
              Day
            </label>
            <select
              id="menu-day"
              className="min-h-11 rounded-lg border border-border bg-surface px-3 text-sm capitalize text-main"
              {...register('day')}
            >
              {DAYS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <InputField label="Breakfast (comma-separated)" name="breakfast" {...register('breakfast')} />
          <InputField label="Lunch (comma-separated)" name="lunch" {...register('lunch')} />
          <InputField label="Snacks (comma-separated)" name="snacks" {...register('snacks')} />
          <InputField label="Dinner (comma-separated)" name="dinner" {...register('dinner')} />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              loading={actionLoading}
              className="bg-gradient-to-r from-orange-500 to-amber-500 text-white"
            >
              Save Menu
            </Button>
          </div>
        </form>
      </Modal>
    </OperationsLayout>
  );
}
