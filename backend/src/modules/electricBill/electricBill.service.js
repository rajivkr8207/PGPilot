import mongoose from 'mongoose';
import ElectricityBill from './electricBill.model.js';
import MeterReading from '../meterReading/meterReading.model.js';
import Payment from '../payment/payment.model.js';
import Property from '../property/property.model.js';
import Tenant from '../tenant/tenant.model.js';
import User from '../user/user.model.js';
import { ROLES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';
import {
  assertManagerAssignedToProperty,
  getAssignedPropertyIds,
} from '../../utils/propertyAccess.js';

const populateBill = (query) => {
  let populated = query
    .populate('propertyId', 'name city')
    .populate('roomId', 'roomNumber floorNumber')
    .populate('meterReadingId', 'previousReading currentReading unitsConsumed readingDate');
  populated = populated.populate({
    path: 'tenantId',
    select: 'userId tenantCode status',
    populate: { path: 'userId', select: 'name email phone' },
  });
  return populated;
};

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

export const createElectricBillService = async (requester, payload) => {
  if (!mongoose.isValidObjectId(payload.meterReadingId))
    throw new ApiError(400, 'Invalid meter reading ID');
  const reading = await MeterReading.findById(payload.meterReadingId);
  if (!reading) throw new ApiError(404, 'Meter reading not found');
  const property = await verifyPropertyAccess(reading.propertyId, requester);
  const eligibleTenantIds =
    reading.tenantIds?.length > 0
      ? reading.tenantIds.map((tenantId) => String(tenantId))
      : reading.tenantId
        ? [String(reading.tenantId)]
        : [];
  if (eligibleTenantIds.length === 0) {
    throw new ApiError(400, 'Cannot create a bill without a tenant linked to the meter reading');
  }
  if (eligibleTenantIds.length > 1 && payload.unitsConsumed === undefined) {
    throw new ApiError(400, 'Specify the tenant share of units for a room with multiple tenants');
  }
  const tenantId =
    payload.tenantId || (eligibleTenantIds.length === 1 ? eligibleTenantIds[0] : null);
  if (!tenantId || !eligibleTenantIds.includes(String(tenantId))) {
    throw new ApiError(
      400,
      'Select a tenant assigned to the room when this meter reading was recorded',
    );
  }
  const unitsConsumed = Number(payload.unitsConsumed ?? reading.unitsConsumed);
  if (unitsConsumed > reading.unitsConsumed) {
    throw new ApiError(400, 'Tenant units cannot exceed the meter reading consumption');
  }
  const [allocated] = await ElectricityBill.aggregate([
    { $match: { meterReadingId: reading._id, status: { $ne: 'cancelled' } } },
    { $group: { _id: null, unitsConsumed: { $sum: '$unitsConsumed' } } },
  ]);
  if (Number(allocated?.unitsConsumed || 0) + unitsConsumed > reading.unitsConsumed) {
    throw new ApiError(400, 'Total tenant bill units cannot exceed the meter reading consumption');
  }

  const duplicate = await ElectricityBill.findOne({
    propertyId: reading.propertyId,
    roomId: reading.roomId,
    tenantId,
    billingMonth: payload.billingMonth,
    billingYear: payload.billingYear,
  });
  if (duplicate)
    throw new ApiError(409, 'An electricity bill already exists for this room and billing period');

  const totalAmount = Number((unitsConsumed * Number(payload.ratePerUnit)).toFixed(2));
  return ElectricityBill.create({
    organizationId: property.organizationId,
    propertyId: property._id,
    roomId: reading.roomId,
    tenantId,
    meterReadingId: reading._id,
    billingMonth: payload.billingMonth,
    billingYear: payload.billingYear,
    unitsConsumed,
    ratePerUnit: payload.ratePerUnit,
    totalAmount,
    dueDate: payload.dueDate,
    status: totalAmount === 0 ? 'paid' : 'pending',
    paidAt: totalAmount === 0 ? new Date() : null,
    notes: payload.notes,
  });
};

export const getElectricBillsService = async (requester, query = {}) => {
  const filter = {};
  if (requester?.role === ROLES.TENANT) {
    const tenant = await Tenant.findOne({ userId: requester._id }).select('_id');
    if (!tenant) {
      return { bills: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 0 } };
    }
    filter.tenantId = tenant._id;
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
        return { bills: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 0 } };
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
  if (query.tenantId && requester?.role !== ROLES.TENANT) filter.tenantId = query.tenantId;
  if (query.status) filter.status = query.status;
  if (query.billingMonth) filter.billingMonth = Number(query.billingMonth);
  if (query.billingYear) filter.billingYear = Number(query.billingYear);

  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const [bills, total] = await Promise.all([
    populateBill(ElectricityBill.find(filter))
      .sort({ billingYear: -1, billingMonth: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    ElectricityBill.countDocuments(filter),
  ]);
  return { bills, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
};

export const getElectricBillByIdService = async (billId, requester) => {
  if (!mongoose.isValidObjectId(billId)) throw new ApiError(400, 'Invalid electricity bill ID');
  const bill = await populateBill(ElectricityBill.findById(billId));
  if (!bill) throw new ApiError(404, 'Electricity bill not found');
  if (requester?.role === ROLES.TENANT) {
    const tenantId = bill.tenantId?._id || bill.tenantId;
    const tenant = await Tenant.findById(tenantId).select('userId');
    if (!tenant || String(tenant.userId) !== String(requester._id)) {
      throw new ApiError(403, 'Access denied');
    }
  } else {
    await verifyPropertyAccess(bill.propertyId?._id || bill.propertyId, requester);
  }
  return bill;
};

export const updateElectricBillService = async (billId, requester, payload) => {
  if (!mongoose.isValidObjectId(billId)) throw new ApiError(400, 'Invalid electricity bill ID');
  const bill = await ElectricityBill.findById(billId);
  if (!bill) throw new ApiError(404, 'Electricity bill not found');
  await verifyPropertyAccess(bill.propertyId, requester);
  if (bill.status === 'cancelled' || bill.status === 'paid') {
    throw new ApiError(400, 'Cancelled or paid bills cannot be edited');
  }

  if (payload.ratePerUnit !== undefined) {
    if (await Payment.exists({ electricBillId: bill._id, status: 'pending' })) {
      throw new ApiError(409, 'Cannot change bill amount while a payment is pending');
    }
    const totalAmount = Number((bill.unitsConsumed * Number(payload.ratePerUnit)).toFixed(2));
    if (totalAmount < bill.paidAmount)
      throw new ApiError(400, 'Bill amount cannot be less than the amount already paid');
    bill.ratePerUnit = payload.ratePerUnit;
    bill.totalAmount = totalAmount;
    bill.status = bill.paidAmount > 0 ? 'partially_paid' : 'pending';
  }
  if (payload.dueDate !== undefined) bill.dueDate = payload.dueDate;
  if (payload.notes !== undefined) bill.notes = payload.notes;
  await bill.save();
  return populateBill(ElectricityBill.findById(bill._id));
};

export const cancelElectricBillService = async (billId, requester) => {
  if (!mongoose.isValidObjectId(billId)) throw new ApiError(400, 'Invalid electricity bill ID');
  const bill = await ElectricityBill.findById(billId);
  if (!bill) throw new ApiError(404, 'Electricity bill not found');
  await verifyPropertyAccess(bill.propertyId, requester);
  if (bill.paidAmount > 0 || bill.status === 'paid') {
    throw new ApiError(400, 'A bill with payments cannot be cancelled');
  }
  if (await Payment.exists({ electricBillId: bill._id, status: 'success' })) {
    throw new ApiError(400, 'A bill with successful payments cannot be cancelled');
  }
  bill.status = 'cancelled';
  await bill.save();
  return bill;
};

export const deleteElectricBillService = async (billId, requester) => {
  if (!mongoose.isValidObjectId(billId)) throw new ApiError(400, 'Invalid electricity bill ID');
  const bill = await ElectricityBill.findById(billId);
  if (!bill) throw new ApiError(404, 'Electricity bill not found');
  await verifyPropertyAccess(bill.propertyId, requester);
  if (bill.paidAmount > 0 || (await Payment.exists({ electricBillId: bill._id }))) {
    throw new ApiError(400, 'A bill with payment records cannot be deleted; cancel it instead');
  }
  await bill.deleteOne();
};
