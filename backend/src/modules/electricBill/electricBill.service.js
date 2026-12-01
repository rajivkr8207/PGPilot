import mongoose from 'mongoose';
import ElectricityBill from './electricBill.model.js';
import MeterReading from '../meterReading/meterReading.model.js';
import Payment from '../payment/payment.model.js';
import Property from '../property/property.model.js';
import User from '../user/user.model.js';
import { ROLES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';

const populateBill = (query) => {
  let populated = query
    .populate('propertyId', 'name city')
    .populate('roomId', 'roomNumber floorNumber')
    .populate('meterReadingId', 'previousReading currentReading unitsConsumed readingDate');
  if (mongoose.models.Tenant) populated = populated.populate('tenantId', 'name email phone');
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
    if (manager?.organizationId && String(manager.organizationId) === String(property.organizationId)) {
      return property;
    }
  }
  throw new ApiError(403, 'Access denied');
};

export const createElectricBillService = async (requester, payload) => {
  if (!mongoose.isValidObjectId(payload.meterReadingId)) throw new ApiError(400, 'Invalid meter reading ID');
  const reading = await MeterReading.findById(payload.meterReadingId);
  if (!reading) throw new ApiError(404, 'Meter reading not found');
  const property = await verifyPropertyAccess(reading.propertyId, requester);
  if (!reading.tenantId) throw new ApiError(400, 'Cannot create a bill without a tenant linked to the meter reading');

  const duplicate = await ElectricityBill.findOne({
    propertyId: reading.propertyId,
    roomId: reading.roomId,
    tenantId: reading.tenantId,
    billingMonth: payload.billingMonth,
    billingYear: payload.billingYear,
  });
  if (duplicate) throw new ApiError(409, 'An electricity bill already exists for this room and billing period');

  const totalAmount = Number((reading.unitsConsumed * Number(payload.ratePerUnit)).toFixed(2));
  return ElectricityBill.create({
    organizationId: property.organizationId,
    propertyId: property._id,
    roomId: reading.roomId,
    tenantId: reading.tenantId,
    meterReadingId: reading._id,
    billingMonth: payload.billingMonth,
    billingYear: payload.billingYear,
    unitsConsumed: reading.unitsConsumed,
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
        return { bills: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 0 } };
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
    if (String(bill.tenantId?._id || bill.tenantId) !== String(requester._id)) {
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
    const totalAmount = Number((bill.unitsConsumed * Number(payload.ratePerUnit)).toFixed(2));
    if (totalAmount < bill.paidAmount) throw new ApiError(400, 'Bill amount cannot be less than the amount already paid');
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
  if (bill.paidAmount > 0 || await Payment.exists({ electricBillId: bill._id })) {
    throw new ApiError(400, 'A bill with payment records cannot be deleted; cancel it instead');
  }
  await bill.deleteOne();
};