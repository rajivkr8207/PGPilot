import mongoose from 'mongoose';
import Bed from './bed.model.js';
import Tenant from '../tenant/tenant.model.js';
import Property from '../property/property.model.js';
import Room from '../room/room.model.js';
import User from '../user/user.model.js';
import { ROLES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';
import {
  assertManagerAssignedToProperty,
  getAssignedPropertyIds,
} from '../../utils/propertyAccess.js';

const populateBed = (query) =>
  query.populate('propertyId', 'name city').populate('roomId', 'roomNumber floorNumber status');

const verifyPropertyAccess = async (propertyId, requester) => {
  if (!mongoose.isValidObjectId(propertyId)) throw new ApiError(400, 'Invalid property ID');
  const property = await Property.findById(propertyId);
  if (!property) throw new ApiError(404, 'Property not found');
  if (requester?.role === ROLES.SUPER_ADMIN) return property;
  if (requester?.role === ROLES.PG_OWNER && String(property.ownerId) === String(requester._id)) {
    return property;
  }
  if (requester?.role === ROLES.PG_MANAGER) {
    const manager = await User.findById(requester._id).select('organizationId');
    if (
      manager?.organizationId &&
      String(manager.organizationId) === String(property.organizationId)
    ) {
      await assertManagerAssignedToProperty(property._id, requester._id);
      return property;
    }
  }
  throw new ApiError(403, 'Access denied');
};

export const createBedService = async (requester, payload) => {
  const property = await verifyPropertyAccess(payload.propertyId, requester);
  const room = await Room.findById(payload.roomId);
  if (!room) throw new ApiError(404, 'Room not found');
  if (String(room.propertyId) !== String(property._id)) {
    throw new ApiError(400, 'Room does not belong to the specified property');
  }
  if (room.status !== 'active') throw new ApiError(400, 'Beds can only be added to active rooms');

  const duplicate = await Bed.exists({ roomId: room._id, bedNumber: payload.bedNumber.trim() });
  if (duplicate) throw new ApiError(409, 'Bed number already exists in this room');
  return Bed.create({
    organizationId: property.organizationId,
    propertyId: property._id,
    roomId: room._id,
    bedNumber: payload.bedNumber,
    bedType: payload.bedType,
    monthlyRent: payload.monthlyRent,
    description: payload.description,
  });
};

export const getBedsService = async (requester, query = {}) => {
  const filter = {};
  if (requester?.role === ROLES.TENANT) {
    const tenant = await Tenant.findOne({
      userId: requester._id,
      status: { $in: ['active', 'notice_period'] },
    }).select('bedId');
    if (!tenant) return { beds: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 0 } };
    filter._id = tenant.bedId;
  } else if (requester?.role === ROLES.PG_OWNER) {
    if (query.propertyId) {
      await verifyPropertyAccess(query.propertyId, requester);
      filter.propertyId = query.propertyId;
    } else {
      const properties = await Property.find({ ownerId: requester._id }).select('_id');
      filter.propertyId = { $in: properties.map(({ _id }) => _id) };
    }
  } else if (requester?.role === ROLES.PG_MANAGER) {
    if (query.propertyId) {
      await verifyPropertyAccess(query.propertyId, requester);
      filter.propertyId = query.propertyId;
    } else {
      const manager = await User.findById(requester._id).select('organizationId');
      if (!manager?.organizationId) {
        return { beds: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 0 } };
      }
      filter.organizationId = manager.organizationId;
      filter.propertyId = { $in: await getAssignedPropertyIds(requester._id) };
    }
  } else if (requester?.role === ROLES.SUPER_ADMIN) {
    if (query.propertyId) filter.propertyId = query.propertyId;
    if (query.organizationId) filter.organizationId = query.organizationId;
  } else {
    throw new ApiError(403, 'Access denied');
  }

  if (query.roomId) filter.roomId = query.roomId;
  if (query.status && requester?.role !== ROLES.TENANT) filter.status = query.status;
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const [beds, total] = await Promise.all([
    populateBed(Bed.find(filter))
      .sort({ propertyId: 1, roomId: 1, bedNumber: 1 })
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
  if (requester?.role === ROLES.TENANT) {
    const tenant = await Tenant.findOne({
      userId: requester._id,
      bedId: bed._id,
      status: { $in: ['active', 'notice_period'] },
    });
    if (!tenant) throw new ApiError(403, 'Access denied');
  } else {
    await verifyPropertyAccess(bed.propertyId?._id || bed.propertyId, requester);
  }
  return bed;
};

export const updateBedService = async (bedId, requester, payload) => {
  if (!mongoose.isValidObjectId(bedId)) throw new ApiError(400, 'Invalid bed ID');
  const bed = await Bed.findById(bedId);
  if (!bed) throw new ApiError(404, 'Bed not found');
  await verifyPropertyAccess(bed.propertyId, requester);

  if (payload.status === 'occupied') {
    throw new ApiError(400, 'Bed occupancy is managed through tenant check-in');
  }
  if (payload.status && payload.status !== bed.status) {
    const occupant = await Tenant.exists({
      bedId: bed._id,
      status: { $in: ['active', 'notice_period'] },
    });
    if (occupant) throw new ApiError(409, 'Cannot change the status of an occupied bed');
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
  for (const field of ['bedType', 'monthlyRent', 'status', 'description']) {
    if (payload[field] !== undefined) bed[field] = payload[field];
  }
  await bed.save();
  return populateBed(Bed.findById(bed._id));
};

export const deleteBedService = async (bedId, requester) => {
  if (!mongoose.isValidObjectId(bedId)) throw new ApiError(400, 'Invalid bed ID');
  const bed = await Bed.findById(bedId);
  if (!bed) throw new ApiError(404, 'Bed not found');
  await verifyPropertyAccess(bed.propertyId, requester);
  if (await Tenant.exists({ bedId: bed._id })) {
    throw new ApiError(409, 'Cannot delete a bed with tenant history; mark it inactive instead');
  }
  await bed.deleteOne();
};
