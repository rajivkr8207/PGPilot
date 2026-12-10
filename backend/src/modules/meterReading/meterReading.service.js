import mongoose from 'mongoose';
import MeterReading from './meterReading.model.js';
import ElectricBill from '../electricBill/electricBill.model.js';
import Room from '../room/room.model.js';
import Tenant from '../tenant/tenant.model.js';
import ManagerAssignment from '../managerAssignment/managerAssignment.model.js';
import { ROLES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';

const populateReading = (query) =>
  query
    .populate('ownerId', 'name email phone')
    .populate('pgId', 'name pgCode')
    .populate('roomId', 'roomNumber floorNumber')
    .populate('recordedBy', 'name email');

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

export const createMeterReadingService = async (requester, payload) => {
  const room = await Room.findById(payload.roomId);
  if (!room) throw new ApiError(404, 'Room not found');
  await verifyOwnerOrManagerAccess(room.ownerId, requester);

  const readingDate = payload.readingDate || new Date();
  const previousReadingRecord = await MeterReading.findOne({
    roomId: room._id,
  }).sort({ readingDate: -1, createdAt: -1 });
  if (previousReadingRecord && readingDate <= previousReadingRecord.readingDate) {
    throw new ApiError(400, 'Reading date must be later than the previous reading');
  }

  const tenants = await Tenant.find({
    roomId: room._id,
    status: { $in: ['active', 'notice_period'] },
  }).sort({ checkInDate: -1, createdAt: -1 });

  return MeterReading.create({
    ownerId: room.ownerId,
    pgId: room.pgId,
    roomId: room._id,
    tenantId: tenants.length === 1 ? tenants[0]._id : null,
    tenantIds: tenants.map((tenant) => tenant._id),
    previousReading: previousReadingRecord?.currentReading || 0,
    currentReading: payload.currentReading,
    readingDate,
    recordedBy: requester._id,
    notes: payload.notes,
  });
};

export const getMeterReadingsService = async (requester, query = {}) => {
  const filter = {};
  if (requester?.role === ROLES.TENANT) {
    const tenant = await Tenant.findOne({ userId: requester._id }).select('_id');
    if (!tenant) {
      return {
        meterReadings: [],
        pagination: { total: 0, page: 1, limit: Number(query.limit) || 10, totalPages: 0 },
      };
    }
    filter.$or = [{ tenantId: tenant._id }, { tenantIds: tenant._id }];
  } else if (requester?.role === ROLES.PG_OWNER) {
    filter.ownerId = requester._id;
  } else if (requester?.role === ROLES.PG_MANAGER) {
    const ownerIds = await getAssignedOwnerIds(requester._id);
    if (ownerIds.length === 0) {
      return { meterReadings: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 0 } };
    }
    filter.ownerId = { $in: ownerIds };
  } else if (requester?.role === ROLES.SUPER_ADMIN) {
    if (query.ownerId) filter.ownerId = query.ownerId;
  } else {
    throw new ApiError(403, 'Access denied');
  }

  if (query.pgId) filter.pgId = query.pgId;
  if (query.roomId) filter.roomId = query.roomId;
  if (query.tenantId && requester?.role !== ROLES.TENANT) filter.tenantId = query.tenantId;

  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const [meterReadings, total] = await Promise.all([
    populateReading(MeterReading.find(filter))
      .sort({ readingDate: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    MeterReading.countDocuments(filter),
  ]);
  return {
    meterReadings,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const getMeterReadingByIdService = async (readingId, requester) => {
  if (!mongoose.isValidObjectId(readingId)) throw new ApiError(400, 'Invalid meter reading ID');
  const reading = await populateReading(MeterReading.findById(readingId));
  if (!reading) throw new ApiError(404, 'Meter reading not found');
  if (requester?.role === ROLES.TENANT) {
    const tenant = await Tenant.findOne({ userId: requester._id }).select('_id');
    if (
      !tenant ||
      (String(reading.tenantId) !== String(tenant._id) &&
        !(reading.tenantIds || []).some((id) => String(id) === String(tenant._id)))
    ) {
      throw new ApiError(403, 'Access denied');
    }
  } else {
    await verifyOwnerOrManagerAccess(reading.ownerId?._id || reading.ownerId, requester);
  }
  return reading;
};

export const updateMeterReadingService = async (readingId, requester, payload) => {
  if (!mongoose.isValidObjectId(readingId)) throw new ApiError(400, 'Invalid meter reading ID');
  const reading = await MeterReading.findById(readingId);
  if (!reading) throw new ApiError(404, 'Meter reading not found');
  await verifyOwnerOrManagerAccess(reading.ownerId, requester);
  if (await ElectricBill.exists({ meterReadingId: reading._id })) {
    throw new ApiError(409, 'A meter reading linked to a bill cannot be edited');
  }
  const laterReading = await MeterReading.exists({
    roomId: reading.roomId,
    readingDate: { $gt: reading.readingDate },
  });
  if (laterReading) throw new ApiError(409, 'Only the latest meter reading can be edited');
  if (payload.currentReading !== undefined) reading.currentReading = payload.currentReading;
  if (payload.notes !== undefined) reading.notes = payload.notes;
  await reading.save();
  return populateReading(MeterReading.findById(reading._id));
};

export const deleteMeterReadingService = async (readingId, requester) => {
  if (!mongoose.isValidObjectId(readingId)) throw new ApiError(400, 'Invalid meter reading ID');
  const reading = await MeterReading.findById(readingId);
  if (!reading) throw new ApiError(404, 'Meter reading not found');
  await verifyOwnerOrManagerAccess(reading.ownerId, requester);
  if (await ElectricBill.exists({ meterReadingId: reading._id })) {
    throw new ApiError(409, 'A meter reading linked to a bill cannot be deleted');
  }
  const laterReading = await MeterReading.exists({
    roomId: reading.roomId,
    readingDate: { $gt: reading.readingDate },
  });
  if (laterReading) throw new ApiError(409, 'Only the latest meter reading can be deleted');
  await reading.deleteOne();
};
