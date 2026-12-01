import mongoose from 'mongoose';
import Deposit from './deposit.model.js';
import Property from '../property/property.model.js';
import Tenant from '../tenant/tenant.model.js';
import User from '../user/user.model.js';
import DepositTransaction from './depositTransaction.model.js';
import { ROLES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';
import {
  assertManagerAssignedToProperty,
  getAssignedPropertyIds,
} from '../../utils/propertyAccess.js';

const populateDeposit = (query) =>
  query
    .populate('propertyId', 'name city')
    .populate({
      path: 'tenantId',
      select: 'userId tenantCode status roomId bedId',
      populate: { path: 'userId', select: 'name email phone' },
    })
    .populate('createdBy', 'name email role');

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

export const createDepositService = async (requester, payload) => {
  const property = await verifyPropertyAccess(payload.propertyId, requester);
  if (!mongoose.isValidObjectId(payload.tenantId)) throw new ApiError(400, 'Invalid tenant ID');
  const tenant = await Tenant.findById(payload.tenantId);
  if (!tenant) throw new ApiError(404, 'Tenant not found');
  if (String(tenant.propertyId) !== String(property._id)) {
    throw new ApiError(400, 'Tenant does not belong to the specified property');
  }
  const existing = await Deposit.findOne({
    propertyId: property._id,
    tenantId: tenant._id,
    status: { $in: ['pending', 'held'] },
  });
  if (existing) throw new ApiError(409, 'An unsettled deposit already exists for this tenant');

  return Deposit.create({
    organizationId: property.organizationId,
    propertyId: property._id,
    tenantId: tenant._id,
    totalAmount: Number(Number(payload.totalAmount).toFixed(2)),
    depositDate: payload.depositDate || new Date(),
    notes: payload.notes,
    createdBy: requester._id,
  });
};

export const getDepositsService = async (requester, query = {}) => {
  const filter = {};
  if (requester?.role === ROLES.TENANT) {
    const tenant = await Tenant.findOne({ userId: requester._id }).select('_id');
    if (!tenant)
      return { deposits: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 0 } };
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
        return { deposits: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 0 } };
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

  if (query.tenantId && requester?.role !== ROLES.TENANT) filter.tenantId = query.tenantId;
  if (query.status) filter.status = query.status;
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const [deposits, total] = await Promise.all([
    populateDeposit(Deposit.find(filter))
      .sort({ depositDate: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Deposit.countDocuments(filter),
  ]);
  return { deposits, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
};

export const getDepositByIdService = async (depositId, requester) => {
  if (!mongoose.isValidObjectId(depositId)) throw new ApiError(400, 'Invalid deposit ID');
  const deposit = await populateDeposit(Deposit.findById(depositId));
  if (!deposit) throw new ApiError(404, 'Deposit not found');
  if (requester?.role === ROLES.TENANT) {
    const tenant = await Tenant.findById(deposit.tenantId?._id || deposit.tenantId).select(
      'userId',
    );
    if (!tenant || String(tenant.userId) !== String(requester._id))
      throw new ApiError(403, 'Access denied');
  } else {
    await verifyPropertyAccess(deposit.propertyId?._id || deposit.propertyId, requester);
  }
  return deposit;
};

export const recordDepositPaymentService = async (
  depositId,
  requester,
  { amount, paymentMethod = 'cash', transactionId },
) => {
  if (!mongoose.isValidObjectId(depositId)) throw new ApiError(400, 'Invalid deposit ID');
  const existing = await Deposit.findById(depositId);
  if (!existing) throw new ApiError(404, 'Deposit not found');
  await verifyPropertyAccess(existing.propertyId, requester);
  const session = await mongoose.startSession();
  try {
    let updatedDeposit;
    await session.withTransaction(async () => {
      const deposit = await Deposit.findById(depositId).session(session);
      if (!deposit) throw new ApiError(404, 'Deposit not found');
      if (['refunded', 'partially_refunded', 'settled'].includes(deposit.status)) {
        throw new ApiError(400, 'A settled deposit cannot receive additional payments');
      }
      if (!['cash', 'upi', 'bank_transfer', 'card'].includes(paymentMethod)) {
        throw new ApiError(400, 'Deposit payments must use an offline payment method');
      }
      if (transactionId) {
        const duplicate = await DepositTransaction.findOne({
          depositId: deposit._id,
          reference: transactionId.trim(),
        }).session(session);
        if (duplicate) throw new ApiError(409, 'This deposit payment reference already exists');
      }
      const paymentAmount = Number(Number(amount).toFixed(2));
      if (paymentAmount < 0.01) {
        throw new ApiError(400, 'Payment amount must be at least 0.01');
      }
      const paidAmount = deposit.paidAmount + paymentAmount;
      if (paidAmount > deposit.totalAmount) {
        throw new ApiError(400, 'Payment exceeds the remaining deposit amount');
      }
      deposit.paidAmount = paidAmount;
      deposit.status = paidAmount >= deposit.totalAmount ? 'held' : 'pending';
      await deposit.save({ session });
      await DepositTransaction.create(
        [
          {
            organizationId: deposit.organizationId,
            propertyId: deposit.propertyId,
            tenantId: deposit.tenantId,
            depositId: deposit._id,
            type: 'collection',
            amount: paymentAmount,
            balanceAfter: paidAmount,
            paymentMethod,
            reference: transactionId?.trim(),
            recordedBy: requester._id,
          },
        ],
        { session },
      );
      updatedDeposit = deposit;
    });
    return populateDeposit(Deposit.findById(updatedDeposit._id));
  } catch (error) {
    if (error?.code === 11000) {
      throw new ApiError(409, 'This deposit payment reference already exists');
    }
    throw error;
  } finally {
    await session.endSession();
  }
};

export const getDepositTransactionsService = async (depositId, requester) => {
  if (!mongoose.isValidObjectId(depositId)) throw new ApiError(400, 'Invalid deposit ID');
  const deposit = await Deposit.findById(depositId);
  if (!deposit) throw new ApiError(404, 'Deposit not found');
  if (requester?.role === ROLES.TENANT) {
    const tenant = await Tenant.findById(deposit.tenantId).select('userId');
    if (!tenant || String(tenant.userId) !== String(requester._id)) {
      throw new ApiError(403, 'Access denied');
    }
  } else {
    await verifyPropertyAccess(deposit.propertyId, requester);
  }
  return DepositTransaction.find({ depositId: deposit._id })
    .populate('recordedBy', 'name role')
    .sort({ createdAt: 1, _id: 1 })
    .limit(100);
};

export const settleDepositService = async (depositId, requester, payload) => {
  if (!mongoose.isValidObjectId(depositId)) throw new ApiError(400, 'Invalid deposit ID');
  const existing = await Deposit.findById(depositId);
  if (!existing) throw new ApiError(404, 'Deposit not found');
  await verifyPropertyAccess(existing.propertyId, requester);
  const session = await mongoose.startSession();
  try {
    let settledDeposit;
    await session.withTransaction(async () => {
      const deposit = await Deposit.findById(depositId).session(session);
      if (!deposit) throw new ApiError(404, 'Deposit not found');
      if (deposit.status !== 'held') {
        throw new ApiError(400, 'Only a fully paid deposit can be settled');
      }
      const tenant = await Tenant.findById(deposit.tenantId).select('status').session(session);
      if (!tenant || tenant.status !== 'vacated') {
        throw new ApiError(400, 'Deposit can only be settled after the tenant has checked out');
      }
      const deductedAmount = Number(Number(payload.deductedAmount).toFixed(2));
      const refundedAmount = Number(Number(payload.refundedAmount).toFixed(2));
      const collectedCents = Math.round(deposit.paidAmount * 100);
      if (Math.round((deductedAmount + refundedAmount) * 100) !== collectedCents) {
        throw new ApiError(400, 'Deducted and refunded amounts must equal the amount collected');
      }
      if (deductedAmount > 0 && !payload.deductionReason?.trim()) {
        throw new ApiError(400, 'A reason is required when deducting from the deposit');
      }

      deposit.deductedAmount = deductedAmount;
      deposit.refundedAmount = refundedAmount;
      deposit.deductionReason = payload.deductionReason;
      deposit.settledAt = new Date();
      deposit.status =
        refundedAmount === 0
          ? 'settled'
          : refundedAmount === deposit.paidAmount
            ? 'refunded'
            : 'partially_refunded';
      await deposit.save({ session });

      const transactions = [];
      let remainingBalance = deposit.paidAmount;
      if (deductedAmount > 0) {
        remainingBalance -= deductedAmount;
        transactions.push({
          organizationId: deposit.organizationId,
          propertyId: deposit.propertyId,
          tenantId: deposit.tenantId,
          depositId: deposit._id,
          type: 'deduction',
          amount: deductedAmount,
          balanceAfter: remainingBalance,
          reason: payload.deductionReason,
          recordedBy: requester._id,
        });
      }
      if (refundedAmount > 0) {
        remainingBalance -= refundedAmount;
        transactions.push({
          organizationId: deposit.organizationId,
          propertyId: deposit.propertyId,
          tenantId: deposit.tenantId,
          depositId: deposit._id,
          type: 'refund',
          amount: refundedAmount,
          balanceAfter: remainingBalance,
          recordedBy: requester._id,
        });
      }
      if (transactions.length) await DepositTransaction.create(transactions, { session });
      settledDeposit = deposit;
    });
    return populateDeposit(Deposit.findById(settledDeposit._id));
  } finally {
    await session.endSession();
  }
};
