import mongoose from 'mongoose';
import Rent from './rent.model.js';
import Tenant from '../tenant/tenant.model.js';
import Room from '../room/room.model.js';
import Property from '../property/property.model.js';
import User from '../user/user.model.js';
import Payment from '../payment/payment.model.js';
import { ROLES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';
import {
  assertManagerAssignedToProperty,
  getAssignedPropertyIds,
} from '../../utils/propertyAccess.js';

const EDITABLE_RENT_FIELDS = ['rentAmount', 'dueDate', 'notes'];

const populateRentQuery = (query) => {
  let populated = query
    .populate('organizationId', 'name status')
    .populate('propertyId', 'name city ownerId')
    .populate('roomId', 'roomNumber floorNumber');

  populated = populated.populate({
    path: 'tenantId',
    select: 'userId tenantCode status',
    populate: { path: 'userId', select: 'name email phone' },
  });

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
    await assertManagerAssignedToProperty(property._id, requester._id);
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

  if (!mongoose.isValidObjectId(payload.tenantId)) {
    throw new ApiError(400, 'Invalid tenant ID');
  }
  const tenant = await Tenant.findById(payload.tenantId);
  if (!tenant) {
    throw new ApiError(404, 'Tenant not found');
  }
  if (
    String(tenant.propertyId) !== String(property._id) ||
    String(tenant.roomId) !== String(room._id) ||
    tenant.status === 'vacated'
  ) {
    throw new ApiError(400, 'Tenant is not currently assigned to this room and property');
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

  const rentAmount = Number(Number(payload.rentAmount).toFixed(2));
  const paidAmount = Number(payload.paidAmount || 0);
  if (paidAmount !== 0) {
    throw new ApiError(400, 'Rent payments must be recorded through the payment endpoint');
  }

  return Rent.create({
    organizationId: property.organizationId,
    propertyId: property._id,
    roomId: room._id,
    tenantId: payload.tenantId,
    billingMonth: payload.billingMonth,
    billingYear: payload.billingYear,
    rentAmount,
    paidAmount: 0,
    dueDate: payload.dueDate,
    status: 'pending',
    notes: payload.notes,
    paidAt: null,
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
      filter.propertyId = { $in: await getAssignedPropertyIds(requester._id) };
    }
  } else if (requester?.role === ROLES.TENANT) {
    const tenant = await Tenant.findOne({ userId: requester._id }).select('_id');
    if (!tenant) {
      return {
        rents: [],
        pagination: { total: 0, page: 1, limit: Number(query.limit) || 10, totalPages: 0 },
      };
    }
    filter.tenantId = tenant._id;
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
    const tenant = await Tenant.findById(tenantId).select('userId');
    if (!tenant || String(tenant.userId) !== String(requester._id)) {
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
  if (payload?.status !== undefined) {
    throw new ApiError(400, 'Use the rent status endpoint to change status');
  }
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

  if (updateData.rentAmount !== undefined) {
    if (await Payment.exists({ rentId: rent._id, status: 'pending' })) {
      throw new ApiError(409, 'Cannot change rent amount while a payment is pending');
    }
    const newRentAmount = Number(Number(updateData.rentAmount).toFixed(2));
    updateData.rentAmount = newRentAmount;
    if (newRentAmount < rent.paidAmount) {
      throw new ApiError(400, 'Rent amount cannot be less than already paid amount');
    }
    if (rent.status === 'cancelled') {
      throw new ApiError(400, 'Cancelled rent records cannot be repriced');
    }
    if (rent.paidAmount >= newRentAmount) {
      updateData.status = 'paid';
      updateData.paidAt = rent.paidAt || new Date();
    } else if (rent.paidAmount > 0) {
      updateData.status = 'partially_paid';
      updateData.paidAt = null;
    } else if (rent.status === 'paid') {
      updateData.status = 'pending';
      updateData.paidAt = null;
    }
  }

  return Rent.findByIdAndUpdate(rentId, { $set: updateData }, { new: true, runValidators: true });
};

export const recordRentPaymentService = async (
  rentId,
  requester,
  { amount, paidAt, notes, paymentMethod = 'cash', transactionId },
) => {
  if (!mongoose.isValidObjectId(rentId)) {
    throw new ApiError(400, 'Invalid rent ID');
  }

  const rent = await Rent.findById(rentId);
  if (!rent) {
    throw new ApiError(404, 'Rent record not found');
  }

  await verifyPropertyAccess(rent.propertyId, requester);

  if (!['cash', 'upi', 'bank_transfer', 'card'].includes(paymentMethod)) {
    throw new ApiError(400, 'Rent payments recorded here must use an offline payment method');
  }
  const session = await mongoose.startSession();
  try {
    let updatedRent;
    await session.withTransaction(async () => {
      const currentRent = await Rent.findById(rentId).session(session);
      if (!currentRent) throw new ApiError(404, 'Rent record not found');
      if (currentRent.status === 'cancelled') {
        throw new ApiError(400, 'Cannot record payment for a cancelled rent record');
      }
      if (currentRent.status === 'paid') {
        throw new ApiError(400, 'Rent is already fully paid');
      }
      if (transactionId) {
        const duplicate = await Payment.findOne({ transactionId: transactionId.trim() }).session(
          session,
        );
        if (duplicate) throw new ApiError(409, 'A payment with this transaction ID already exists');
      }

      const paymentAmount = Number(Number(amount).toFixed(2));
      if (paymentAmount < 1) {
        throw new ApiError(400, 'Rent payment amount must be at least 1');
      }
      const newPaidAmount = currentRent.paidAmount + paymentAmount;
      if (newPaidAmount > currentRent.rentAmount) {
        throw new ApiError(400, 'Payment amount exceeds remaining rent balance');
      }
      const isFullyPaid = newPaidAmount >= currentRent.rentAmount;
      const paymentDate = paidAt || new Date();
      currentRent.paidAmount = newPaidAmount;
      currentRent.status = isFullyPaid ? 'paid' : 'partially_paid';
      currentRent.paidAt = isFullyPaid ? paymentDate : currentRent.paidAt;
      if (notes !== undefined) currentRent.notes = notes;
      await currentRent.save({ session });

      await Payment.create(
        [
          {
            organizationId: currentRent.organizationId,
            propertyId: currentRent.propertyId,
            tenantId: currentRent.tenantId,
            rentId: currentRent._id,
            amount: paymentAmount,
            paymentType: 'rent',
            paymentMethod,
            transactionId: transactionId?.trim() || null,
            paymentDate,
            status: 'success',
            receivedBy: requester._id,
            notes,
          },
        ],
        { session },
      );
      updatedRent = currentRent;
    });
    return updatedRent;
  } catch (error) {
    if (error?.code === 11000) {
      throw new ApiError(409, 'A payment with this transaction ID already exists');
    }
    throw error;
  } finally {
    await session.endSession();
  }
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

  if (!['overdue', 'cancelled'].includes(status)) {
    throw new ApiError(400, 'Rent payment status is derived from recorded payments');
  }
  if (rent.paidAmount > 0 && status === 'cancelled') {
    throw new ApiError(400, 'Cannot cancel rent after payments have been recorded');
  }
  if (status === 'cancelled' && (await Payment.exists({ rentId: rent._id }))) {
    throw new ApiError(400, 'Cannot cancel rent while payment records exist');
  }
  if (rent.paidAmount >= rent.rentAmount) {
    throw new ApiError(400, 'A fully paid rent record cannot be marked overdue or cancelled');
  }

  const updateFields = { status };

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

  if (await Payment.exists({ rentId: rent._id })) {
    throw new ApiError(400, 'Cannot delete a rent record with payment history');
  }

  await Rent.findByIdAndDelete(rentId);
  return null;
};
