import mongoose from 'mongoose';
import Bed from './bed.model.js';
import Room from '../room/room.model.js';
import ManagerAssignment from '../managerAssignment/managerAssignment.model.js';
import { ROLES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';

const populateBed = (query) =>
  query
    .populate('pgId', 'name pgCode')
    .populate('roomId', 'roomNumber floorNumber status ownerId pgId')
    .populate('ownerId', 'name email phone');

const getAssignedOwnerIds = async (managerId) => {
  const assignments = await ManagerAssignment.find({
    managerId,
    status: 'active',
  }).select('assignedBy');
  return assignments.map((a) => a.assignedBy);
};

const verifyOwnerOrManagerAccess = async (ownerId, requester) => {
  const targetOwnerId = ownerId?._id || ownerId;
  if (requester?.role === ROLES.SUPER_ADMIN) return;
  if (requester?.role === ROLES.PG_OWNER && String(targetOwnerId) === String(requester._id)) {
    return;
  }
  if (requester?.role === ROLES.PG_MANAGER) {
    const assigned = await ManagerAssignment.exists({
      assignedBy: targetOwnerId,
      managerId: requester._id,
      status: 'active',
    });
    if (assigned) return;
  }
  throw new ApiError(403, 'Access denied');
};

export const createBedService = async (requester, payload) => {
  const room = await Room.findById(payload.roomId);
  if (!room) throw new ApiError(404, 'Room not found');
  await verifyOwnerOrManagerAccess(room.ownerId, requester);
  if (room.status !== 'active') throw new ApiError(400, 'Beds can only be added to active rooms');

  const duplicate = await Bed.exists({ roomId: room._id, bedNumber: payload.bedNumber.trim() });
  if (duplicate) throw new ApiError(409, 'Bed number already exists in this room');

  const capacity = payload.capacity ?? 2;
  const occupiedCount = payload.occupiedCount ?? 0;
  if (occupiedCount > capacity) {
    throw new ApiError(400, 'Occupied count cannot exceed bed capacity');
  }

  return Bed.create({
    ownerId: room.ownerId,
    pgId: room.pgId,
    roomId: room._id,
    bedNumber: payload.bedNumber.trim(),
    bedType: payload.bedType,
    capacity,
    occupiedCount,
    monthlyRent: payload.monthlyRent,
    status: occupiedCount >= capacity ? 'occupied' : 'available',
    description: payload.description,
  });
};

export const getBedsService = async (requester, query = {}) => {
  const filter = {};
  if (requester?.role === ROLES.TENANT) {
    filter.status = 'available';
  } else if (requester?.role === ROLES.PG_OWNER) {
    filter.ownerId = requester._id;
  } else if (requester?.role === ROLES.PG_MANAGER) {
    const ownerIds = await getAssignedOwnerIds(requester._id);
    if (ownerIds.length === 0) {
      return { beds: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 0 } };
    }
    filter.ownerId = { $in: ownerIds };
  } else if (requester?.role === ROLES.SUPER_ADMIN) {
    if (query.ownerId) filter.ownerId = query.ownerId;
  } else {
    throw new ApiError(403, 'Access denied');
  }

  if (query.pgId) filter.pgId = query.pgId;
  if (query.roomId) filter.roomId = query.roomId;
  if (query.status && requester?.role !== ROLES.TENANT) filter.status = query.status;
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const [beds, total] = await Promise.all([
    populateBed(Bed.find(filter))
      .sort({ roomId: 1, bedNumber: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Bed.countDocuments(filter),
  ]);
  return { beds, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
};

export const getBedByIdService = async (bedId, requester) => {
  if (!mongoose.isValidObjectId(bedId)) throw new ApiError(400, 'Invalid bed ID');
  const bed = await populateBed(Bed.findById(bedId));
  if (!bed) throw new ApiError(404, 'Bed not found');
  if (requester?.role !== ROLES.TENANT) {
    await verifyOwnerOrManagerAccess(bed.ownerId?._id || bed.ownerId, requester);
  }
  return bed;
};

export const updateBedService = async (bedId, requester, payload) => {
  if (!mongoose.isValidObjectId(bedId)) throw new ApiError(400, 'Invalid bed ID');
  const bed = await Bed.findById(bedId);
  if (!bed) throw new ApiError(404, 'Bed not found');
  await verifyOwnerOrManagerAccess(bed.ownerId, requester);

  const nextCapacity = payload.capacity ?? bed.capacity;
  const nextOccupiedCount = payload.occupiedCount ?? bed.occupiedCount;
  if (nextOccupiedCount > nextCapacity) {
    throw new ApiError(400, 'Occupied count cannot exceed bed capacity');
  }

  if (
    (payload.status === 'maintenance' || payload.status === 'inactive') &&
    nextOccupiedCount > 0
  ) {
    throw new ApiError(409, 'Cannot change the status of an occupied bed');
  }

  if (payload.bedNumber && payload.bedNumber.trim() !== bed.bedNumber) {
    const duplicate = await Bed.exists({
      _id: { $ne: bed._id },
      roomId: bed.roomId,
      bedNumber: payload.bedNumber.trim(),
    });
    if (duplicate) throw new ApiError(409, 'Bed number already exists in this room');
    bed.bedNumber = payload.bedNumber.trim();
  }

  bed.capacity = nextCapacity;
  bed.occupiedCount = nextOccupiedCount;
  if (payload.status === 'maintenance' || payload.status === 'inactive') {
    bed.status = payload.status;
  } else if (
    (bed.status === 'maintenance' || bed.status === 'inactive') &&
    payload.status === undefined &&
    payload.occupiedCount === undefined
  ) {
    // Keep maintenance/inactive status when neither status nor occupancy is updated.
  } else {
    bed.status = nextOccupiedCount >= nextCapacity ? 'occupied' : 'available';
  }

  for (const field of ['bedType', 'monthlyRent', 'description']) {
    if (payload[field] !== undefined) bed[field] = payload[field];
  }
  await bed.save();
  return populateBed(Bed.findById(bed._id));
};

export const deleteBedService = async (bedId, requester) => {
  if (!mongoose.isValidObjectId(bedId)) throw new ApiError(400, 'Invalid bed ID');
  const bed = await Bed.findById(bedId);
  if (!bed) throw new ApiError(404, 'Bed not found');
  await verifyOwnerOrManagerAccess(bed.ownerId, requester);
  if (bed.occupiedCount > 0) {
    throw new ApiError(409, 'Cannot delete an occupied bed; mark it inactive instead');
  }
  await bed.deleteOne();
};
