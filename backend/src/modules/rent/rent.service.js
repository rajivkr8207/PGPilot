import mongoose from 'mongoose';
import Rent from './rent.model.js';
import Room from '../room/room.model.js';
import Property from '../property/property.model.js';
import User from '../user/user.model.js';
import { ROLES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';

const EDITABLE_RENT_FIELDS = ['rentAmount', 'dueDate', 'notes', 'status'];

const populateRentQuery = (query) => {
  let populated = query
    .populate('organizationId', 'name status')
    .populate('propertyId', 'name city ownerId')
    .populate('roomId', 'roomNumber floorNumber');

  if (mongoose.models.Tenant) {
    populated = populated.populate('tenantId', 'name email phone');
  }

  return populated;
};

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
    return property;
  }

  throw new ApiError(403, 'Access denied');
};

export const createRentService = async (requester, payload) => {
  const property = await verifyPropertyAccess(payload.propertyId, requester);

  if (!mongoose.isValidObjectId(payload.roomId)) {
    throw new ApiError(400, 'Invalid room ID');
  }

  const room = await Room.findById(payload.roomId);
  if (!room) {
    throw new ApiError(404, 'Room not found');
  }

  if (String(room.propertyId) !== String(property._id)) {
    throw new ApiError(400, 'Room does not belong to the specified property');
  }

  const existingRent = await Rent.findOne({
    tenantId: payload.tenantId,
    billingMonth: payload.billingMonth,
    billingYear: payload.billingYear,
  });

  if (existingRent) {
    throw new ApiError(
      409,
      'Rent record already exists for this tenant for the selected billing month and year',
    );
  }

  const rentAmount = Number(payload.rentAmount);
  const paidAmount = Number(payload.paidAmount || 0);

  if (paidAmount > rentAmount) {
    throw new ApiError(400, 'Paid amount cannot exceed rent amount');
  }

  let status = 'pending';
  let paidAt = null;
  if (paidAmount >= rentAmount) {
    status = 'paid';
    paidAt = new Date();
  } else if (paidAmount > 0) {
    status = 'partially_paid';
  }

  return Rent.create({
    organizationId: property.organizationId,
    propertyId: property._id,
    roomId: room._id,
    tenantId: payload.tenantId,
    billingMonth: payload.billingMonth,
    billingYear: payload.billingYear,
    rentAmount,
    paidAmount,
    dueDate: payload.dueDate,
    status,
    notes: payload.notes,
    paidAt,
  });
};

export const getRentsService = async (requester, query = {}) => {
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
          rents: [],
          pagination: { total: 0, page: 1, limit: Number(query.limit) || 10, totalPages: 0 },
        };
      }
      filter.organizationId = manager.organizationId;
    }
  } else if (requester?.role === ROLES.TENANT) {
    filter.tenantId = requester._id;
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

  if (query.roomId) {
    filter.roomId = query.roomId;
  }

  if (query.tenantId && requester?.role !== ROLES.TENANT) {
    filter.tenantId = query.tenantId;
  }

  if (query.billingMonth) {
    filter.billingMonth = Number(query.billingMonth);
  }

  if (query.billingYear) {
    filter.billingYear = Number(query.billingYear);
  }

  if (query.status) {
    filter.status = query.status;
  }

  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  const findQuery = populateRentQuery(Rent.find(filter))
    .sort({ billingYear: -1, billingMonth: -1, createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const [rents, total] = await Promise.all([findQuery, Rent.countDocuments(filter)]);

  return {
    rents,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getRentByIdService = async (rentId, requester) => {
  if (!mongoose.isValidObjectId(rentId)) {
    throw new ApiError(400, 'Invalid rent ID');
  }

  const rent = await populateRentQuery(Rent.findById(rentId));
  if (!rent) {
    throw new ApiError(404, 'Rent record not found');
  }

  if (requester?.role === ROLES.TENANT) {
    const tenantId = rent.tenantId?._id || rent.tenantId;
    if (String(tenantId) !== String(requester._id)) {
      throw new ApiError(403, 'Access denied');
    }
    return rent;
  }

  const propertyId = rent.propertyId?._id || rent.propertyId;
  await verifyPropertyAccess(propertyId, requester);

  return rent;
};

export const updateRentService = async (rentId, requester, payload) => {
  if (!mongoose.isValidObjectId(rentId)) {
    throw new ApiError(400, 'Invalid rent ID');
  }

  const updateData = {};
  for (const field of EDITABLE_RENT_FIELDS) {
    if (payload?.[field] !== undefined) {
      updateData[field] = payload[field];
    }
  }

  if (Object.keys(updateData).length === 0) {
    throw new ApiError(400, 'No valid fields provided for update');
  }

  const rent = await Rent.findById(rentId);
  if (!rent) {
    throw new ApiError(404, 'Rent record not found');
  }

  await verifyPropertyAccess(rent.propertyId, requester);

  if (updateData.rentAmount !== undefined && Number(updateData.rentAmount) < rent.paidAmount) {
    throw new ApiError(400, 'Rent amount cannot be less than already paid amount');
  }

  if (updateData.status === 'paid' && !rent.paidAt) {
    updateData.paidAt = new Date();
  }

  return Rent.findByIdAndUpdate(rentId, { $set: updateData }, { new: true, runValidators: true });
};

export const recordRentPaymentService = async (rentId, requester, { amount, paidAt, notes }) => {
  if (!mongoose.isValidObjectId(rentId)) {
    throw new ApiError(400, 'Invalid rent ID');
  }

  const rent = await Rent.findById(rentId);
  if (!rent) {
    throw new ApiError(404, 'Rent record not found');
  }

  await verifyPropertyAccess(rent.propertyId, requester);

  if (rent.status === 'cancelled') {
    throw new ApiError(400, 'Cannot record payment for a cancelled rent record');
  }

  if (rent.status === 'paid') {
    throw new ApiError(400, 'Rent is already fully paid');
  }

  const paymentAmount = Number(amount);
  const newPaidAmount = rent.paidAmount + paymentAmount;

  if (newPaidAmount > rent.rentAmount) {
    throw new ApiError(400, 'Payment amount exceeds remaining rent balance');
  }

  const isFullyPaid = newPaidAmount >= rent.rentAmount;
  const updateFields = {
    paidAmount: newPaidAmount,
    status: isFullyPaid ? 'paid' : 'partially_paid',
    paidAt: isFullyPaid ? paidAt || new Date() : rent.paidAt,
  };

  if (notes !== undefined) {
    updateFields.notes = notes;
  }

  return Rent.findByIdAndUpdate(rentId, { $set: updateFields }, { new: true, runValidators: true });
};

export const updateRentStatusService = async (rentId, status, requester) => {
  if (!mongoose.isValidObjectId(rentId)) {
    throw new ApiError(400, 'Invalid rent ID');
  }

  const rent = await Rent.findById(rentId);
  if (!rent) {
    throw new ApiError(404, 'Rent record not found');
  }

  await verifyPropertyAccess(rent.propertyId, requester);

  const updateFields = { status };
  if (status === 'paid' && !rent.paidAt) {
    updateFields.paidAt = new Date();
  }

  return Rent.findByIdAndUpdate(rentId, { $set: updateFields }, { new: true, runValidators: true });
};

export const deleteRentService = async (rentId, requester) => {
  if (!mongoose.isValidObjectId(rentId)) {
    throw new ApiError(400, 'Invalid rent ID');
  }

  const rent = await Rent.findById(rentId);
  if (!rent) {
    throw new ApiError(404, 'Rent record not found');
  }

  await verifyPropertyAccess(rent.propertyId, requester);

  if (rent.paidAmount > 0) {
    throw new ApiError(
      400,
      'Cannot delete a rent record with recorded payments. Cancel it instead.',
    );
  }

  await Rent.findByIdAndDelete(rentId);
  return null;
};
