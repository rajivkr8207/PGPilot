import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { BedDouble, CalendarClock, Plus } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '../../../components/common/Button.jsx';
import InputField from '../../../components/common/InputField.jsx';
import Loader from '../../../components/common/Loader.jsx';
import Pagination from '../../../components/common/Pagination.jsx';
import Badge from '../../../components/ui/Badge.jsx';
import Card from '../../../components/ui/Card.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import OperationsLayout from '../../shared/components/OperationsLayout.jsx';
import { useRooms } from '../hooks/useRooms.js';

export default function RoomBedBoard() {
  const { rooms, pgs, pagination, loading, actionLoading, error, loadRooms, addRoom, changeRoomStatus, addBed } =
    useRooms();

  const [pgId, setPgId] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [page, setPage] = useState(1);
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [bedRoomTarget, setBedRoomTarget] = useState(null);

  const roomForm = useForm({
    defaultValues: { pgId: '', roomNumber: '', floorNumber: 0, amenitiesText: 'AC, Attached Bath' },
  });
  const bedForm = useForm({
    defaultValues: { bedNumber: '', bedType: 'double', capacity: 2, monthlyRent: 6500 },
  });

  const refreshBoard = () =>
    loadRooms({
      page,
      limit: 12,
      ...(pgId ? { pgId } : {}),
      ...(onlyAvailable ? { onlyAvailable: true } : {}),
    });

  useEffect(() => {
    loadRooms({
      page,
      limit: 12,
      ...(pgId ? { pgId } : {}),
      ...(onlyAvailable ? { onlyAvailable: true } : {}),
    });
  }, [loadRooms, page, pgId, onlyAvailable]);

  const onCreateRoom = async (values) => {
    try {
      await addRoom({
        pgId: values.pgId,
        roomNumber: values.roomNumber.trim(),
        floorNumber: Number(values.floorNumber) || 0,
        amenities: values.amenitiesText
          ? values.amenitiesText
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [],
      });
      toast.success('Room added');
      setRoomModalOpen(false);
      roomForm.reset();
      refreshBoard();
    } catch (errMsg) {
      toast.error(typeof errMsg === 'string' ? errMsg : 'Failed to create room');
    }
  };

  const onCreateBed = async (values) => {
    if (!bedRoomTarget) return;
    try {
      await addBed({
        roomId: bedRoomTarget._id,
        bedNumber: values.bedNumber.trim(),
        bedType: values.bedType,
        capacity: Number(values.capacity),
        monthlyRent: Number(values.monthlyRent),
      });
      toast.success('Bed added to room');
      setBedRoomTarget(null);
      bedForm.reset();
      refreshBoard();
    } catch (errMsg) {
      toast.error(typeof errMsg === 'string' ? errMsg : 'Failed to add bed');
    }
  };

  const handleRoomStatus = async (room, status) => {
    try {
      await changeRoomStatus(room._id, status);
      toast.success(`Room marked ${status}`);
    } catch (errMsg) {
      toast.error(typeof errMsg === 'string' ? errMsg : 'Failed to update status');
    }
  };

  return (
    <OperationsLayout
      title="Rooms & Bed Seat Map"
      subtitle="See vacant vs full rooms, bed capacity (2–3 people per bed), and upcoming checkout dates."
      actions={
        <Button
          onClick={() => {
            roomForm.reset({
              pgId: pgId || pgs[0]?._id || '',
              roomNumber: '',
              floorNumber: 0,
              amenitiesText: 'WiFi, Fan',
            });
            setRoomModalOpen(true);
          }}
          className="bg-gradient-to-r from-orange-500 to-amber-500 text-white hover:brightness-110"
        >
          <Plus className="h-4 w-4" />
          Add Room
        </Button>
      }
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={pgId}
            onChange={(e) => {
              setPgId(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by PG"
            className="min-h-10 rounded-lg border border-border bg-surface px-3 text-sm text-main"
          >
            <option value="">All PGs</option>
            {pgs.map((pg) => (
              <option key={pg._id} value={pg._id}>
                {pg.name} ({pg.pgCode})
              </option>
            ))}
          </select>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-main">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => {
                setOnlyAvailable(e.target.checked);
                setPage(1);
              }}
              className="accent-orange-500"
            />
            Only Vacant Rooms
          </label>
        </div>

        <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Vacant
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> Partial
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" /> Full
          </span>
        </div>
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
        <Loader className="py-16" label="Loading room seat map..." />
      ) : rooms.length === 0 ? (
        <Card className="p-10 text-center">
          <BedDouble className="mx-auto h-10 w-10 text-[var(--text-muted)]" />
          <p className="mt-3 text-sm font-medium text-main">No rooms found</p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Add a room and create beds to see live seat-map availability.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {rooms.map((room) => (
            <Card key={room._id} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-main">Room {room.roomNumber}</h2>
                      <span className="text-xs text-[var(--text-secondary)]">
                        Floor {room.floorNumber}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {room.pgId?.name || 'PG'} ({room.pgId?.pgCode || '—'})
                    </p>
                  </div>

                  <Badge tone={room.hasVacancy ? 'success' : room.status === 'active' ? 'danger' : 'warning'}>
                    {room.status !== 'active'
                      ? room.status
                      : room.hasVacancy
                        ? `${room.availableSlots} / ${room.totalCapacity} free`
                        : 'Full'}
                  </Badge>
                </div>

                {/* Seat Map Grid of Beds */}
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  {(room.beds || []).length === 0 ? (
                    <p className="col-span-2 rounded-lg border border-dashed border-border py-4 text-center text-xs text-[var(--text-secondary)]">
                      No beds added yet
                    </p>
                  ) : (
                    room.beds.map((bed) => {
                      const occ = bed.occupiedCount ?? 0;
                      const cap = bed.capacity ?? 2;
                      const isFull = occ >= cap || bed.status === 'occupied';
                      const isPartial = occ > 0 && occ < cap;
                      const slotTone = isFull
                        ? 'border-rose-500/40 bg-rose-500/10'
                        : isPartial
                          ? 'border-amber-500/40 bg-amber-500/10'
                          : 'border-emerald-500/40 bg-emerald-500/10';

                      return (
                        <div key={bed._id} className={`rounded-lg border p-2.5 text-xs ${slotTone}`}>
                          <div className="flex items-center justify-between font-semibold text-main">
                            <span>Bed {bed.bedNumber}</span>
                            <span>
                              {occ}/{cap}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                            ₹{bed.monthlyRent}/mo &middot; {Math.max(0, cap - occ)} left
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>

                {room.nextVacancyDate && (
                  <div className="mt-3 flex items-center gap-1.5 rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-xs text-amber-600 dark:text-amber-400">
                    <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Upcoming vacancy:{' '}
                      {new Date(room.nextVacancyDate).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    bedForm.reset({ bedNumber: '', bedType: 'double', capacity: 2, monthlyRent: 6500 });
                    setBedRoomTarget(room);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Bed
                </Button>

                <select
                  value={room.status}
                  onChange={(e) => handleRoomStatus(room, e.target.value)}
                  aria-label={`Status for Room ${room.roomNumber}`}
                  className="rounded-md border border-border bg-surface px-2 py-1 text-xs text-main"
                >
                  <option value="active">active</option>
                  <option value="maintenance">maintenance</option>
                  <option value="inactive">inactive</option>
                </select>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Pagination
        className="mt-6"
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={setPage}
      />

      {/* Add Room Modal */}
      <Modal open={roomModalOpen} onClose={() => setRoomModalOpen(false)} title="Add Room">
        <form onSubmit={roomForm.handleSubmit(onCreateRoom)} className="grid gap-4">
          <div className="grid gap-1.5">
            <label className="text-sm font-medium text-main" htmlFor="room-pg">
              Select PG
            </label>
            <select
              id="room-pg"
              className="min-h-11 rounded-lg border border-border bg-surface px-3 text-sm text-main"
              {...roomForm.register('pgId', { required: 'PG is required' })}
            >
              <option value="">Select a PG</option>
              {pgs.map((pg) => (
                <option key={pg._id} value={pg._id}>
                  {pg.name} ({pg.pgCode})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <InputField
              label="Room Number"
              name="roomNumber"
              placeholder="101"
              error={roomForm.formState.errors.roomNumber?.message}
              {...roomForm.register('roomNumber', { required: 'Room number is required' })}
            />
            <InputField
              label="Floor Number"
              name="floorNumber"
              type="number"
              {...roomForm.register('floorNumber')}
            />
          </div>
          <InputField
            label="Amenities (comma-separated)"
            name="amenitiesText"
            {...roomForm.register('amenitiesText')}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setRoomModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              loading={actionLoading}
              className="bg-gradient-to-r from-orange-500 to-amber-500 text-white"
            >
              Create Room
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Bed Modal */}
      <Modal
        open={Boolean(bedRoomTarget)}
        onClose={() => setBedRoomTarget(null)}
        title={`Add Bed to Room ${bedRoomTarget?.roomNumber || ''}`}
      >
        <form onSubmit={bedForm.handleSubmit(onCreateBed)} className="grid gap-4">
          <InputField
            label="Bed Number"
            name="bedNumber"
            placeholder="B1"
            error={bedForm.formState.errors.bedNumber?.message}
            {...bedForm.register('bedNumber', { required: 'Bed number is required' })}
          />
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-1.5">
              <label className="text-sm font-medium text-main" htmlFor="bedType">
                Bed Type
              </label>
              <select
                id="bedType"
                className="min-h-11 rounded-lg border border-border bg-surface px-3 text-sm text-main"
                {...bedForm.register('bedType')}
              >
                <option value="single">Single</option>
                <option value="double">Double</option>
                <option value="bunk">Bunk</option>
              </select>
            </div>
            <InputField
              label="Capacity (1–3 people)"
              name="capacity"
              type="number"
              min={1}
              max={3}
              {...bedForm.register('capacity', { min: 1, max: 3 })}
            />
          </div>
          <InputField
            label="Monthly Rent (₹)"
            name="monthlyRent"
            type="number"
            {...bedForm.register('monthlyRent', { required: 'Rent is required', min: 1 })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setBedRoomTarget(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              loading={actionLoading}
              className="bg-gradient-to-r from-orange-500 to-amber-500 text-white"
            >
              Add Bed
            </Button>
          </div>
        </form>
      </Modal>
    </OperationsLayout>
  );
}
