import mongoose from 'mongoose';
import Room from './room.model.js';
import Bed from '../bed/bed.model.js';
import Tenant from '../tenant/tenant.model.js';
import { pgmodel as PG } from '../pg/pg.model.js';
import ManagerAssignment from '../managerAssignment/managerAssignment.model.js';
import { ROLES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';

const EDITABLE_ROOM_FIELDS = ['roomNumber', 'floorNumber', 'description', 'status', 'amenities'];

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getAssignedOwnerIds = async (managerId) => {
  const assignments = await ManagerAssignment.find({
    managerId,
    status: 'active',
  }).select('assignedBy');
  return assignments.map((a) => a.assignedBy);
};

const verifyRoomAccess = async (room, requester) => {
  const ownerId = room.ownerId?._id || room.ownerId;
  if (requester?.role === ROLES.SUPER_ADMIN) {
    return;
  }
  if (requester?.role === ROLES.PG_OWNER) {
    if (String(ownerId) !== String(requester._id)) {
      throw new ApiError(403, 'Access denied: You do not own this room');
    }
    return;
  }
  if (requester?.role === ROLES.PG_MANAGER) {
    const assigned = await ManagerAssignment.exists({
      assignedBy: ownerId,
      managerId: requester._id,
      status: 'active',
    });
    if (!assigned) {
      throw new ApiError(403, 'Access denied: You are not assigned to this owner');
    }
    return;
  }
  throw new ApiError(403, 'Access denied');
};

const assertRoomStatusCanBeSet = async (room, status) => {
  if (status === 'inactive' || status === 'maintenance') {
    const hasOccupants = await Bed.exists({ roomId: room._id, occupiedCount: { $gt: 0 } });
    if (hasOccupants) {
      throw new ApiError(
        409,
        `Cannot mark a room as ${status} while beds have occupants`,
      );
    }
  }
};

const attachBedSummaryToRooms = async (rooms) => {
  if (rooms.length === 0) return [];
  const roomIds = rooms.map((r) => r._id);
  const [beds, tenants] = await Promise.all([
    Bed.find({ roomId: { $in: roomIds } }).sort({ bedNumber: 1 }),
    Tenant.find({
      roomId: { $in: roomIds },
      status: { $in: ['active', 'notice_period'] },
      $or: [{ status: 'notice_period' }, { expectedCheckOutDate: { $ne: null } }],
    })
      .select('roomId bedId status expectedCheckOutDate userId')
      .populate('userId', 'name phone')
      .sort({ expectedCheckOutDate: 1 }),
  ]);

  const bedsByRoom = new Map();
  for (const bed of beds) {
    const key = String(bed.roomId);
    if (!bedsByRoom.has(key)) bedsByRoom.set(key, []);
    bedsByRoom.get(key).push(bed.toJSON());
  }

  const vacanciesByRoom = new Map();
  for (const tenant of tenants) {
    const key = String(tenant.roomId);
    if (!vacanciesByRoom.has(key)) vacanciesByRoom.set(key, []);
    vacanciesByRoom.get(key).push({
      tenantId: tenant._id,
      bedId: tenant.bedId,
      status: tenant.status,
      expectedCheckOutDate: tenant.expectedCheckOutDate,
      tenantName: tenant.userId?.name || null,
    });
  }

  return rooms.map((room) => {
    const roomObj = typeof room.toJSON === 'function' ? room.toJSON() : { ...room };
    const roomBeds = bedsByRoom.get(String(room._id)) || [];
    const upcomingVacancies = vacanciesByRoom.get(String(room._id)) || [];
    const datedVacancy = upcomingVacancies.find((v) => v.expectedCheckOutDate);

    let availableBeds = 0;
    let occupiedBeds = 0;
    let totalCapacity = 0;
    let occupiedCount = 0;

    for (const bed of roomBeds) {
      const cap = bed.capacity ?? 2;
      const occ = bed.occupiedCount ?? 0;
      if (bed.status === 'available' || bed.status === 'occupied') {
        totalCapacity += cap;
      }
      occupiedCount += occ;
      if (bed.status === 'available' && occ < cap) {
        availableBeds += 1;
      } else if (bed.status === 'occupied' || occ >= cap) {
        occupiedBeds += 1;
      }
    }

    const availableSlots = Math.max(0, totalCapacity - occupiedCount);

    return {
      ...roomObj,
      totalBeds: roomBeds.length,
      availableBeds,
      occupiedBeds,
      totalCapacity,
      occupiedCount,
      availableSlots,
      hasVacancy: roomObj.status === 'active' && availableSlots > 0,
      nextVacancyDate: datedVacancy ? datedVacancy.expectedCheckOutDate : null,
      upcomingVacancies,
      beds: roomBeds,
    };
  });
};

export const createRoomService = async (requester, payload) => {
  const pg = await PG.findById(payload.pgId);
  if (!pg) {
    throw new ApiError(404, 'PG not found');
  }
  await verifyRoomAccess({ ownerId: pg.ownerId }, requester);
  if (!pg.isActive) {
    throw new ApiError(400, 'Cannot create room in an inactive PG');
  }

  const normalizedRoomNumber = payload.roomNumber.trim();
  const existingRoom = await Room.findOne({
    pgId: pg._id,
    roomNumber: normalizedRoomNumber,
  });

  if (existingRoom) {
    throw new ApiError(409, 'Room number already exists in this PG');
  }

  const roomData = { ownerId: pg.ownerId, pgId: pg._id };
  for (const field of EDITABLE_ROOM_FIELDS) {
    if (payload?.[field] !== undefined) {
      roomData[field] = payload[field];
    }
  }

  const room = await Room.create(roomData);
  const [roomWithSummary] = await attachBedSummaryToRooms([room]);
  return roomWithSummary;
};

export const getRoomsService = async (requester, query = {}) => {
  const filter = {};

  if (requester?.role === ROLES.PG_OWNER) {
    filter.ownerId = requester._id;
  } else if (requester?.role === ROLES.PG_MANAGER) {
    const ownerIds = await getAssignedOwnerIds(requester._id);
    if (ownerIds.length === 0) {
      return {
        rooms: [],
        pagination: { total: 0, page: 1, limit: Number(query.limit) || 10, totalPages: 0 },
      };
    }
    filter.ownerId = { $in: ownerIds };
  } else if (requester?.role === ROLES.SUPER_ADMIN) {
    if (query.ownerId) {
      filter.ownerId = query.ownerId;
    }
  } else {
    throw new ApiError(403, 'Access denied');
  }

  if (query.pgId) {
    filter.pgId = query.pgId;
  }

  if (query.status) {
    filter.status = query.status;
  }

  if (query.floorNumber !== undefined && query.floorNumber !== '') {
    filter.floorNumber = Number(query.floorNumber);
  }

  if (query.search && query.search.trim()) {
    const searchRegex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ roomNumber: searchRegex }, { description: searchRegex }];
  }

  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  if (query.onlyAvailable) {
    const allRooms = await Room.find(filter)
      .populate('ownerId', 'name email phone')
      .populate('pgId', 'name pgCode address.city')
      .sort({ floorNumber: 1, roomNumber: 1 });
    const roomsWithSummary = (await attachBedSummaryToRooms(allRooms)).filter(
      (room) => room.hasVacancy,
    );
    const total = roomsWithSummary.length;
    return {
      rooms: roomsWithSummary.slice(skip, skip + limit),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  const [rooms, total] = await Promise.all([
    Room.find(filter)
      .populate('ownerId', 'name email phone')
      .populate('pgId', 'name pgCode address.city')
      .sort({ floorNumber: 1, roomNumber: 1 })
      .skip(skip)
      .limit(limit),
    Room.countDocuments(filter),
  ]);

  return {
    rooms: await attachBedSummaryToRooms(rooms),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getRoomByIdService = async (roomId, requester) => {
  if (!mongoose.isValidObjectId(roomId)) {
    throw new ApiError(400, 'Invalid room ID');
  }

  const room = await Room.findById(roomId)
    .populate('ownerId', 'name email phone')
    .populate('pgId', 'name pgCode address.city');

  if (!room) {
    throw new ApiError(404, 'Room not found');
  }

  await verifyRoomAccess(room, requester);

  const [roomWithSummary] = await attachBedSummaryToRooms([room]);
  return roomWithSummary;
};

export const updateRoomService = async (roomId, requester, payload) => {
  if (!mongoose.isValidObjectId(roomId)) {
    throw new ApiError(400, 'Invalid room ID');
  }

  const updateData = {};
  for (const field of EDITABLE_ROOM_FIELDS) {
    if (payload?.[field] !== undefined) {
      updateData[field] = payload[field];
    }
  }

  if (Object.keys(updateData).length === 0) {
    throw new ApiError(400, 'No valid fields provided for update');
  }

  const room = await Room.findById(roomId);
  if (!room) {
    throw new ApiError(404, 'Room not found');
  }

  await verifyRoomAccess(room, requester);

  if (updateData.status !== undefined) {
    await assertRoomStatusCanBeSet(room, updateData.status);
  }

  if (updateData.roomNumber) {
    const duplicate = await Room.findOne({
      _id: { $ne: room._id },
      pgId: room.pgId,
      roomNumber: updateData.roomNumber.trim(),
    });

    if (duplicate) {
      throw new ApiError(409, 'Room number already exists in this PG');
    }
  }

  const updated = await Room.findByIdAndUpdate(
    roomId,
    { $set: updateData },
    { new: true, runValidators: true },
  );
  const [roomWithSummary] = await attachBedSummaryToRooms([updated]);
  return roomWithSummary;
};

export const updateRoomStatusService = async (roomId, status, requester) => {
  if (!mongoose.isValidObjectId(roomId)) {
    throw new ApiError(400, 'Invalid room ID');
  }

  const room = await Room.findById(roomId);
  if (!room) {
    throw new ApiError(404, 'Room not found');
  }

  await verifyRoomAccess(room, requester);

  await assertRoomStatusCanBeSet(room, status);

  const updated = await Room.findByIdAndUpdate(
    roomId,
    { $set: { status } },
    { new: true, runValidators: true },
  );
  const [roomWithSummary] = await attachBedSummaryToRooms([updated]);
  return roomWithSummary;
};

export const deleteRoomService = async (roomId, requester) => {
  if (!mongoose.isValidObjectId(roomId)) {
    throw new ApiError(400, 'Invalid room ID');
  }

  const room = await Room.findById(roomId);
  if (!room) {
    throw new ApiError(404, 'Room not found');
  }

  await verifyRoomAccess(room, requester);

  if (await Bed.exists({ roomId: room._id })) {
    throw new ApiError(409, 'Cannot delete a room that has beds; delete the beds first');
  }

  await Room.findByIdAndDelete(roomId);
  return null;
};
