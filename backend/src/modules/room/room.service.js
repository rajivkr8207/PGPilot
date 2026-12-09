import mongoose from 'mongoose';
import Room from './room.model.js';
import Bed from '../bed/bed.model.js';
import Tenant from '../tenant/tenant.model.js';
import Rent from '../rent/rent.model.js';
import MeterReading from '../meterReading/meterReading.model.js';
import ElectricityBill from '../electricBill/electricBill.model.js';
import Complaint from '../Complaint/Complaint.model.js';
import Property from '../property/property.model.js';
import User from '../user/user.model.js';
import { ROLES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';
import {
  assertManagerAssignedToProperty,
  getAssignedPropertyIds,
} from '../../utils/propertyAccess.js';

const EDITABLE_ROOM_FIELDS = ['roomNumber', 'floorNumber', 'description', 'status', 'amenities'];

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const verifyPropertyAccess = async (propertyId, requester) => {
  if (!mongoose.isValidObjectId(propertyId)) {
    throw new ApiError(400, 'Invalid property ID');
  }

  const property = await Property.findById(propertyId);
  if (!property) {
    throw new ApiError(404, 'Property not found');
  }

  if (requester?.role === ROLES.SUPER_ADMIN) {
    return property;
  }

  if (requester?.role === ROLES.PG_OWNER) {
    if (String(property.ownerId) !== String(requester._id)) {
      throw new ApiError(403, 'Access denied: You do not own this property');
    }
    return property;
  }

  if (requester?.role === ROLES.PG_MANAGER) {
    const manager = await User.findById(requester._id).select('organizationId');
    if (
      !manager?.organizationId ||
      String(manager.organizationId) !== String(property.organizationId)
    ) {
      throw new ApiError(403, 'Access denied: Property is outside your organization');
    }
    await assertManagerAssignedToProperty(property._id, requester._id);
    return property;
  }

  throw new ApiError(403, 'Access denied');
};

const assertRoomStatusCanBeSet = async (room, status) => {
  if (
    status === 'inactive' &&
    (await Tenant.exists({ roomId: room._id, status: { $ne: 'vacated' } }))
  ) {
    throw new ApiError(409, 'Cannot deactivate a room with active tenants');
  }
  if (
    status === 'maintenance' &&
    (await Tenant.exists({ roomId: room._id, status: { $in: ['active', 'notice_period'] } }))
  ) {
    throw new ApiError(409, 'Cannot mark a room for maintenance while tenants are assigned');
  }
};

export const createRoomService = async (requester, payload) => {
  const property = await verifyPropertyAccess(payload.propertyId, requester);

  if (property.status !== 'active') {
    throw new ApiError(403, 'Cannot create room in an inactive property');
  }

  const normalizedRoomNumber = payload.roomNumber.trim();
  const existingRoom = await Room.findOne({
    propertyId: property._id,
    roomNumber: normalizedRoomNumber,
  });

  if (existingRoom) {
    throw new ApiError(409, 'Room number already exists in this property');
  }

  const roomData = {
    organizationId: property.organizationId,
    propertyId: property._id,
  };

  for (const field of EDITABLE_ROOM_FIELDS) {
    if (payload?.[field] !== undefined) {
      roomData[field] = payload[field];
    }
  }

  return Room.create(roomData);
};

export const getRoomsService = async (requester, query = {}) => {
  const filter = {};

  if (requester?.role === ROLES.PG_OWNER) {
    if (query.propertyId) {
      await verifyPropertyAccess(query.propertyId, requester);
      filter.propertyId = query.propertyId;
    } else {
      const ownedProperties = await Property.find({ ownerId: requester._id }).select('_id');
      filter.propertyId = { $in: ownedProperties.map((p) => p._id) };
    }
  } else if (requester?.role === ROLES.PG_MANAGER) {
    if (query.propertyId) {
      await verifyPropertyAccess(query.propertyId, requester);
      filter.propertyId = query.propertyId;
    } else {
      const manager = await User.findById(requester._id).select('organizationId');
      if (!manager?.organizationId) {
        return {
          rooms: [],
          pagination: { total: 0, page: 1, limit: Number(query.limit) || 10, totalPages: 0 },
        };
      }
      filter.organizationId = manager.organizationId;
      filter.propertyId = { $in: await getAssignedPropertyIds(requester._id) };
    }
  } else if (requester?.role === ROLES.SUPER_ADMIN) {
    if (query.organizationId) {
      filter.organizationId = query.organizationId;
    }
    if (query.propertyId) {
      filter.propertyId = query.propertyId;
    }
  } else {
    throw new ApiError(403, 'Access denied');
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

  const [rooms, total] = await Promise.all([
    Room.find(filter)
      .populate('propertyId', 'name city status')
      .populate('organizationId', 'name status')
      .sort({ floorNumber: 1, roomNumber: 1 })
      .skip(skip)
      .limit(limit),
    Room.countDocuments(filter),
  ]);

  return {
    rooms,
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
    .populate('propertyId', 'name city status ownerId organizationId')
    .populate('organizationId', 'name status');

  if (!room) {
    throw new ApiError(404, 'Room not found');
  }

  const propertyId = room.propertyId?._id || room.propertyId;
  await verifyPropertyAccess(propertyId, requester);

  return room;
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

  await verifyPropertyAccess(room.propertyId, requester);

  if (updateData.status !== undefined) {
    await assertRoomStatusCanBeSet(room, updateData.status);
  }

  if (updateData.roomNumber) {
    const duplicate = await Room.findOne({
      _id: { $ne: room._id },
      propertyId: room.propertyId,
      roomNumber: updateData.roomNumber.trim(),
    });

    if (duplicate) {
      throw new ApiError(409, 'Room number already exists in this property');
    }
  }

  return Room.findByIdAndUpdate(roomId, { $set: updateData }, { new: true, runValidators: true });
};

export const updateRoomStatusService = async (roomId, status, requester) => {
  if (!mongoose.isValidObjectId(roomId)) {
    throw new ApiError(400, 'Invalid room ID');
  }

  const room = await Room.findById(roomId);
  if (!room) {
    throw new ApiError(404, 'Room not found');
  }

  await verifyPropertyAccess(room.propertyId, requester);

  await assertRoomStatusCanBeSet(room, status);

  return Room.findByIdAndUpdate(roomId, { $set: { status } }, { new: true, runValidators: true });
};

export const deleteRoomService = async (roomId, requester) => {
  if (!mongoose.isValidObjectId(roomId)) {
    throw new ApiError(400, 'Invalid room ID');
  }

  const room = await Room.findById(roomId);
  if (!room) {
    throw new ApiError(404, 'Room not found');
  }

  await verifyPropertyAccess(room.propertyId, requester);

  const hasDependencies = await Promise.all([
    Bed.exists({ roomId: room._id }),
    Tenant.exists({ roomId: room._id }),
    Rent.exists({ roomId: room._id }),
    MeterReading.exists({ roomId: room._id }),
    ElectricityBill.exists({ roomId: room._id }),
    Complaint.exists({ roomId: room._id }),
  ]);
  if (hasDependencies.some(Boolean)) {
    throw new ApiError(409, 'Cannot delete a room with dependent beds or business records');
  }

  await Room.findByIdAndDelete(roomId);
  return null;
};
