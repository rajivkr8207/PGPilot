import mongoose from 'mongoose';
import MeterReading from './meterReading.model.js';
import ElectricBill from '../electricBill/electricBill.model.js';
import Property from '../property/property.model.js';
import Room from '../room/room.model.js';
import Rent from '../rent/rent.model.js';
import User from '../user/user.model.js';
import { ROLES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';

const populateReading = (query) =>
  query
    .populate('propertyId', 'name city')
    .populate('roomId', 'roomNumber floorNumber')
    .populate('recordedBy', 'name email');

const verifyPropertyAccess = async (propertyId, requester) => {
  if (!mongoose.isValidObjectId(propertyId)) {
    throw new ApiError(400, 'Invalid property ID');
  }
  const property = await Property.findById(propertyId);
  if (!property) throw new ApiError(404, 'Property not found');
  if (requester?.role === ROLES.SUPER_ADMIN) return property;
  if (requester?.role === ROLES.PG_OWNER && String(property.ownerId) === String(requester._id)) {
    return property;
  }
  if (requester?.role === ROLES.PG_MANAGER) {
    const manager = await User.findById(requester._id).select('organizationId');
    if (manager?.organizationId && String(manager.organizationId) === String(property.organizationId)) {
      return property;
    }
  }
  throw new ApiError(403, 'Access denied');
};

export const createMeterReadingService = async (requester, payload) => {
  const property = await verifyPropertyAccess(payload.propertyId, requester);
  const room = await Room.findById(payload.roomId);
  if (!room) throw new ApiError(404, 'Room not found');
  if (String(room.propertyId) !== String(property._id)) {
    throw new ApiError(400, 'Room does not belong to the specified property');
  }

  const readingDate = payload.readingDate || new Date();
  const previousReadingRecord = await MeterReading.findOne({
    propertyId: property._id,
    roomId: room._id,
  }).sort({ readingDate: -1, createdAt: -1 });
  if (previousReadingRecord && readingDate <= previousReadingRecord.readingDate) {
    throw new ApiError(400, 'Reading date must be later than the previous reading');
  }

  const currentRent = await Rent.findOne({
    propertyId: property._id,
    roomId: room._id,
    status: { $ne: 'cancelled' },
  }).sort({ billingYear: -1, billingMonth: -1, createdAt: -1 });

  return MeterReading.create({
    organizationId: property.organizationId,
    propertyId: property._id,
    roomId: room._id,
    tenantId: currentRent?.tenantId || null,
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
    filter.tenantId = requester._id;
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
        return { meterReadings: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 0 } };
      }
      filter.organizationId = manager.organizationId;
    }
  } else if (requester?.role === ROLES.SUPER_ADMIN) {
    if (query.propertyId) filter.propertyId = query.propertyId;
    if (query.organizationId) filter.organizationId = query.organizationId;
  } else {
    throw new ApiError(403, 'Access denied');
  }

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
  return { meterReadings, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
};

export const getMeterReadingByIdService = async (readingId, requester) => {
  if (!mongoose.isValidObjectId(readingId)) throw new ApiError(400, 'Invalid meter reading ID');
  const reading = await populateReading(MeterReading.findById(readingId));
  if (!reading) throw new ApiError(404, 'Meter reading not found');
  if (requester?.role === ROLES.TENANT) {
    if (String(reading.tenantId) !== String(requester._id)) throw new ApiError(403, 'Access denied');
  } else {
    await verifyPropertyAccess(reading.propertyId?._id || reading.propertyId, requester);
  }
  return reading;
};

export const updateMeterReadingService = async (readingId, requester, payload) => {
  if (!mongoose.isValidObjectId(readingId)) throw new ApiError(400, 'Invalid meter reading ID');
  const reading = await MeterReading.findById(readingId);
  if (!reading) throw new ApiError(404, 'Meter reading not found');
  await verifyPropertyAccess(reading.propertyId, requester);
  if (await ElectricBill.exists({ meterReadingId: reading._id })) {
    throw new ApiError(409, 'A meter reading linked to a bill cannot be edited');
  }
  const laterReading = await MeterReading.exists({
    propertyId: reading.propertyId,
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
  await verifyPropertyAccess(reading.propertyId, requester);
  if (await ElectricBill.exists({ meterReadingId: reading._id })) {
    throw new ApiError(409, 'A meter reading linked to a bill cannot be deleted');
  }
  const laterReading = await MeterReading.exists({
    propertyId: reading.propertyId,
    roomId: reading.roomId,
    readingDate: { $gt: reading.readingDate },
  });
  if (laterReading) throw new ApiError(409, 'Only the latest meter reading can be deleted');
  await reading.deleteOne();
};