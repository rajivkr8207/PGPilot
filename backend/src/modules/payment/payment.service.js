import crypto from 'crypto';
import mongoose from 'mongoose';
import Payment from './payment.model.js';
import ElectricityBill from '../electricBill/electricBill.model.js';
import Property from '../property/property.model.js';
import Rent from '../rent/rent.model.js';
import Tenant from '../tenant/tenant.model.js';
import User from '../user/user.model.js';
import Config from '../../config/config.js';
import { ROLES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';
import {
  assertManagerAssignedToProperty,
  getAssignedPropertyIds,
} from '../../utils/propertyAccess.js';
import { razorPaycreateOrder, razorPayfetchPayment } from '../../services/payment.service.js';

const runInTransaction = async (operation) => {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await operation(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
};

const populatePaymentQuery = (query) => {
  let populated = query
    .populate('organizationId', 'name status')
    .populate('propertyId', 'name city ownerId')
    .populate('rentId', 'billingMonth billingYear rentAmount paidAmount status')
    .populate('electricBillId', 'billingMonth billingYear totalAmount paidAmount status')
    .populate('receivedBy', 'name email role');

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

const validateLinkedRent = async (rentId, propertyId, tenantId, amount, session) => {
  if (!mongoose.isValidObjectId(rentId)) {
    throw new ApiError(400, 'Invalid rent ID');
  }

  const rentQuery = Rent.findById(rentId);
  if (session) rentQuery.session(session);
  const rent = await rentQuery;
  if (!rent) {
    throw new ApiError(404, 'Rent record not found');
  }

  if (String(rent.propertyId) !== String(propertyId)) {
    throw new ApiError(400, 'Rent record does not belong to the specified property');
  }

  if (String(rent.tenantId) !== String(tenantId)) {
    throw new ApiError(400, 'Rent record does not belong to the specified tenant');
  }

  if (rent.status === 'cancelled') {
    throw new ApiError(400, 'Cannot apply payment to a cancelled rent record');
  }

  if (rent.status === 'paid') {
    throw new ApiError(400, 'Rent is already fully paid');
  }
  if (rent.paidAmount + Number(amount) > rent.rentAmount) {
    throw new ApiError(400, 'Payment amount exceeds remaining rent balance');
  }

  return rent;
};

const applyPaymentToRent = async (rentId, amount, paymentDate, session) => {
  const rentQuery = Rent.findById(rentId);
  if (session) rentQuery.session(session);
  const rent = await rentQuery;
  if (!rent) {
    throw new ApiError(404, 'Linked rent record not found');
  }
  if (rent.status === 'cancelled') {
    throw new ApiError(400, 'Cannot apply payment to a cancelled rent record');
  }

  const newPaidAmount = rent.paidAmount + Number(amount);
  if (newPaidAmount > rent.rentAmount) {
    throw new ApiError(400, 'Payment amount exceeds remaining rent balance');
  }

  const isFullyPaid = newPaidAmount >= rent.rentAmount;
  rent.paidAmount = newPaidAmount;
  rent.status = isFullyPaid ? 'paid' : 'partially_paid';
  rent.paidAt = isFullyPaid ? paymentDate || new Date() : rent.paidAt;
  await rent.save({ session });
  return rent;
};

const reversePaymentFromRent = async (rentId, amount, session) => {
  const rentQuery = Rent.findById(rentId);
  if (session) rentQuery.session(session);
  const rent = await rentQuery;
  if (!rent) return null;

  const newPaidAmount = Math.max(0, rent.paidAmount - Number(amount));
  let newStatus = 'pending';
  if (newPaidAmount >= rent.rentAmount) {
    newStatus = 'paid';
  } else if (newPaidAmount > 0) {
    newStatus = 'partially_paid';
  }

  rent.paidAmount = newPaidAmount;
  rent.status = rent.status === 'cancelled' ? 'cancelled' : newStatus;
  rent.paidAt = newStatus === 'paid' ? rent.paidAt : null;
  await rent.save({ session });
  return rent;
};

const validateLinkedElectricBill = async (
  electricBillId,
  propertyId,
  tenantId,
  amount,
  session,
) => {
  if (!mongoose.isValidObjectId(electricBillId)) {
    throw new ApiError(400, 'Invalid electricity bill ID');
  }
  const billQuery = ElectricityBill.findById(electricBillId);
  if (session) billQuery.session(session);
  const bill = await billQuery;
  if (!bill) throw new ApiError(404, 'Electricity bill not found');
  if (String(bill.propertyId) !== String(propertyId)) {
    throw new ApiError(400, 'Electricity bill does not belong to the specified property');
  }
  if (String(bill.tenantId) !== String(tenantId)) {
    throw new ApiError(400, 'Electricity bill does not belong to the specified tenant');
  }
  if (bill.status === 'cancelled') {
    throw new ApiError(400, 'Cannot pay a cancelled electricity bill');
  }
  if (bill.status === 'paid') throw new ApiError(400, 'Electricity bill is already fully paid');
  if (bill.paidAmount + Number(amount) > bill.totalAmount) {
    throw new ApiError(400, 'Payment amount exceeds the remaining electricity bill balance');
  }
  return bill;
};

const applyPaymentToElectricBill = async (electricBillId, amount, paymentDate, session) => {
  const billQuery = ElectricityBill.findById(electricBillId);
  if (session) billQuery.session(session);
  const bill = await billQuery;
  if (!bill) throw new ApiError(404, 'Linked electricity bill not found');
  if (bill.status === 'cancelled')
    throw new ApiError(400, 'Cannot pay a cancelled electricity bill');
  const newPaidAmount = bill.paidAmount + Number(amount);
  if (newPaidAmount > bill.totalAmount) {
    throw new ApiError(400, 'Payment amount exceeds the remaining electricity bill balance');
  }
  const isFullyPaid = newPaidAmount >= bill.totalAmount;
  bill.paidAmount = newPaidAmount;
  bill.status = isFullyPaid ? 'paid' : 'partially_paid';
  bill.paidAt = isFullyPaid ? paymentDate || new Date() : bill.paidAt;
  await bill.save({ session });
  return bill;
};

const reversePaymentFromElectricBill = async (electricBillId, amount, session) => {
  const billQuery = ElectricityBill.findById(electricBillId);
  if (session) billQuery.session(session);
  const bill = await billQuery;
  if (!bill) return null;
  const newPaidAmount = Math.max(0, bill.paidAmount - Number(amount));
  const status = newPaidAmount === 0 ? 'pending' : 'partially_paid';
  bill.paidAmount = newPaidAmount;
  bill.status = bill.status === 'cancelled' ? 'cancelled' : status;
  bill.paidAt = null;
  await bill.save({ session });
  return bill;
};

const verifyHmacSha256 = (payload, secret, signature) => {
  if (!secret || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const signatureBuf = Buffer.from(String(signature), 'utf8');
  if (expectedBuf.length !== signatureBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, signatureBuf);
};

export const createPaymentService = async (requester, payload) => {
  const property = await verifyPropertyAccess(payload.propertyId, requester);
  const amount = Number(Number(payload.amount).toFixed(2));
  const status = payload.status || 'success';
  if (payload.paymentMethod === 'online') {
    throw new ApiError(400, 'Online payments must be created through the Razorpay order flow');
  }
  if (!['pending', 'success'].includes(status)) {
    throw new ApiError(400, 'Manual payments can only be recorded as pending or successful');
  }
  try {
    return await runInTransaction(async (session) => {
      const tenant = await Tenant.findById(payload.tenantId).select('propertyId').session(session);
      if (!tenant || String(tenant.propertyId) !== String(property._id)) {
        throw new ApiError(400, 'Tenant does not belong to the specified property');
      }

      if (payload.rentId && payload.electricBillId) {
        throw new ApiError(400, 'A payment cannot be linked to both rent and electricity bill');
      }
      if (payload.rentId) {
        if (payload.paymentType !== 'rent') {
          throw new ApiError(400, 'Rent payments must use the rent payment type');
        }
        await validateLinkedRent(payload.rentId, property._id, payload.tenantId, amount, session);
      }
      if (payload.electricBillId) {
        if (payload.paymentType !== 'electricity') {
          throw new ApiError(
            400,
            'Electricity bill payments must use the electricity payment type',
          );
        }
        await validateLinkedElectricBill(
          payload.electricBillId,
          property._id,
          payload.tenantId,
          amount,
          session,
        );
      }

      if (payload.transactionId) {
        const existingTxn = await Payment.findOne({
          transactionId: payload.transactionId.trim(),
        }).session(session);
        if (existingTxn) {
          throw new ApiError(409, 'A payment with this transaction ID already exists');
        }
      }

      const [payment] = await Payment.create(
        [
          {
            organizationId: property.organizationId,
            propertyId: property._id,
            tenantId: payload.tenantId,
            rentId: payload.rentId || null,
            electricBillId: payload.electricBillId || null,
            amount,
            paymentType: payload.paymentType,
            paymentMethod: payload.paymentMethod,
            transactionId: payload.transactionId ? payload.transactionId.trim() : null,
            paymentDate: payload.paymentDate || new Date(),
            status,
            receivedBy: requester._id,
            notes: payload.notes,
          },
        ],
        { session },
      );

      if (status === 'success' && payment.rentId) {
        await applyPaymentToRent(payment.rentId, payment.amount, payment.paymentDate, session);
      }
      if (status === 'success' && payment.electricBillId) {
        await applyPaymentToElectricBill(
          payment.electricBillId,
          payment.amount,
          payment.paymentDate,
          session,
        );
      }
      return payment;
    });
  } catch (error) {
    if (error?.code === 11000) {
      throw new ApiError(409, 'A payment with this transaction ID already exists');
    }
    throw error;
  }
};

export const createRazorpayOrderService = async (requester, payload) => {
  let property;
  let tenantId;

  if (requester?.role === ROLES.TENANT) {
    if (!mongoose.isValidObjectId(payload.propertyId)) {
      throw new ApiError(400, 'Invalid property ID');
    }
    property = await Property.findById(payload.propertyId);
    if (!property) {
      throw new ApiError(404, 'Property not found');
    }
    const tenant = await Tenant.findOne({ userId: requester._id }).select('_id propertyId status');
    if (!tenant || String(tenant.propertyId) !== String(property._id)) {
      throw new ApiError(403, 'Tenant does not belong to the specified property');
    }
    if (
      payload.tenantId &&
      String(payload.tenantId) !== String(requester._id) &&
      String(payload.tenantId) !== String(tenant._id)
    ) {
      throw new ApiError(403, 'Access denied: Cannot create payment order for another tenant');
    }
    if (tenant.status === 'vacated')
      throw new ApiError(403, 'Vacated tenants cannot create payment orders');
    tenantId = tenant._id;
  } else {
    property = await verifyPropertyAccess(payload.propertyId, requester);
    if (!payload.tenantId) {
      throw new ApiError(400, 'Tenant ID is required');
    }
    tenantId = payload.tenantId;
    const tenant = await Tenant.findById(tenantId).select('propertyId');
    if (!tenant || String(tenant.propertyId) !== String(property._id)) {
      throw new ApiError(400, 'Tenant does not belong to the specified property');
    }
  }

  const amount = Number(Number(payload.amount).toFixed(2));

  if (payload.rentId && payload.electricBillId) {
    throw new ApiError(400, 'A payment cannot be linked to both rent and electricity bill');
  }
  if (payload.rentId) {
    if (payload.paymentType !== 'rent') {
      throw new ApiError(400, 'Rent payments must use the rent payment type');
    }
    await validateLinkedRent(payload.rentId, property._id, tenantId, amount);
  }
  if (payload.electricBillId) {
    if (payload.paymentType !== 'electricity') {
      throw new ApiError(400, 'Electricity bill payments must use the electricity payment type');
    }
    await validateLinkedElectricBill(payload.electricBillId, property._id, tenantId, amount);
  }

  const amountInPaise = Math.round(amount * 100);
  const receipt = `pg_${String(property._id).slice(-6)}_${Date.now()}`;

  const order = await razorPaycreateOrder({
    amount: amountInPaise,
    currency: 'INR',
    receipt,
    notes: {
      organizationId: String(property.organizationId),
      propertyId: String(property._id),
      tenantId: String(tenantId),
      ...(payload.rentId ? { rentId: String(payload.rentId) } : {}),
      ...(payload.electricBillId ? { electricBillId: String(payload.electricBillId) } : {}),
      paymentType: payload.paymentType,
    },
  });

  const payment = await Payment.create({
    organizationId: property.organizationId,
    propertyId: property._id,
    tenantId,
    rentId: payload.rentId || null,
    electricBillId: payload.electricBillId || null,
    amount,
    paymentType: payload.paymentType,
    paymentMethod: 'online',
    providerOrderId: order.id,
    status: 'pending',
    receivedBy: requester?.role === ROLES.TENANT ? null : requester._id,
    notes: payload.notes,
  });

  return {
    order,
    payment,
    keyId: Config.razorpay_key_id,
  };
};

export const verifyRazorpayPaymentService = async (
  requester,
  { razorpay_order_id, razorpay_payment_id, razorpay_signature },
) => {
  if (!Config.razorpay_key_secret) {
    throw new ApiError(503, 'Razorpay is not configured on this server');
  }

  const payment = await Payment.findOne({
    $or: [
      { providerOrderId: razorpay_order_id },
      { transactionId: razorpay_order_id },
      { transactionId: razorpay_payment_id },
      { providerPaymentId: razorpay_payment_id },
    ],
  });
  if (!payment) {
    throw new ApiError(404, 'Payment order not found');
  }
  if (payment.paymentMethod !== 'online') {
    throw new ApiError(400, 'This payment is not a Razorpay order');
  }

  if (requester?.role === ROLES.TENANT) {
    const tenant = await Tenant.findOne({ userId: requester._id }).select('_id');
    if (!tenant || String(payment.tenantId) !== String(tenant._id)) {
      throw new ApiError(403, 'Access denied');
    }
  } else if (requester?.role !== ROLES.TENANT) {
    await verifyPropertyAccess(payment.propertyId, requester);
  }

  if (payment.status === 'success') {
    return payment;
  }

  const isSignatureValid = verifyHmacSha256(
    `${razorpay_order_id}|${razorpay_payment_id}`,
    Config.razorpay_key_secret,
    razorpay_signature,
  );

  if (!isSignatureValid) {
    throw new ApiError(400, 'Invalid Razorpay payment signature');
  }

  const providerPayment = await razorPayfetchPayment(razorpay_payment_id);
  if (
    String(providerPayment.order_id) !== String(razorpay_order_id) ||
    Number(providerPayment.amount) !== Math.round(Number(payment.amount) * 100) ||
    providerPayment.currency !== 'INR' ||
    providerPayment.status !== 'captured'
  ) {
    throw new ApiError(400, 'Razorpay payment details do not match the stored order');
  }

  return runInTransaction(async (session) => {
    const currentPayment = await Payment.findById(payment._id).session(session);
    if (!currentPayment) throw new ApiError(404, 'Payment order not found');
    if (currentPayment.status === 'success') return currentPayment;
    if (currentPayment.status !== 'pending') {
      throw new ApiError(409, 'Payment order is no longer pending');
    }

    const paymentDate = providerPayment.created_at
      ? new Date(Number(providerPayment.created_at) * 1000)
      : new Date();
    if (currentPayment.rentId) {
      await applyPaymentToRent(currentPayment.rentId, currentPayment.amount, paymentDate, session);
    }
    if (currentPayment.electricBillId) {
      await applyPaymentToElectricBill(
        currentPayment.electricBillId,
        currentPayment.amount,
        paymentDate,
        session,
      );
    }
    currentPayment.status = 'success';
    currentPayment.providerPaymentId = razorpay_payment_id;
    currentPayment.paymentDate = paymentDate;
    await currentPayment.save({ session });
    return currentPayment;
  });
};

export const handleRazorpayWebhookService = async (rawBody, body, signature) => {
  const webhookSecret = Config.razorpay_key_secret;
  if (!webhookSecret) {
    throw new ApiError(503, 'Razorpay webhook secret is not configured');
  }

  const payloadString = rawBody ? rawBody.toString('utf8') : JSON.stringify(body || {});
  const isValid = verifyHmacSha256(payloadString, webhookSecret, signature);
  if (!isValid) {
    throw new ApiError(400, 'Invalid Razorpay webhook signature');
  }

  const event = body?.event;
  const paymentEntity = body?.payload?.payment?.entity;
  const orderId = paymentEntity?.order_id || body?.payload?.order?.entity?.id;
  const paymentId = paymentEntity?.id;

  if (!orderId) {
    return { received: true, processed: false };
  }

  const payment = await Payment.findOne({
    $or: [
      { providerOrderId: orderId },
      { transactionId: orderId },
      ...(paymentId ? [{ providerPaymentId: paymentId }, { transactionId: paymentId }] : []),
    ],
  });

  if (!payment) {
    return { received: true, processed: false };
  }

  if (event === 'payment.captured' || event === 'order.paid') {
    if (
      payment.paymentMethod !== 'online' ||
      !paymentEntity ||
      paymentEntity.status !== 'captured' ||
      Number(paymentEntity.amount) !== Math.round(Number(payment.amount) * 100) ||
      paymentEntity.currency !== 'INR' ||
      String(paymentEntity.order_id) !== String(orderId)
    ) {
      return { received: true, processed: false };
    }
    if (payment.status !== 'success') {
      await runInTransaction(async (session) => {
        const currentPayment = await Payment.findById(payment._id).session(session);
        if (!currentPayment || currentPayment.status === 'success') return;
        if (currentPayment.status !== 'pending') return;
        const paymentDate = paymentEntity.created_at
          ? new Date(Number(paymentEntity.created_at) * 1000)
          : new Date();
        if (currentPayment.rentId) {
          await applyPaymentToRent(
            currentPayment.rentId,
            currentPayment.amount,
            paymentDate,
            session,
          );
        }
        if (currentPayment.electricBillId) {
          await applyPaymentToElectricBill(
            currentPayment.electricBillId,
            currentPayment.amount,
            paymentDate,
            session,
          );
        }
        currentPayment.status = 'success';
        currentPayment.providerPaymentId = paymentId || null;
        currentPayment.paymentDate = paymentDate;
        await currentPayment.save({ session });
      });
    }
    return { received: true, processed: true, status: 'success' };
  }

  if (
    event === 'payment.failed' &&
    payment.paymentMethod === 'online' &&
    payment.status === 'pending' &&
    paymentEntity?.status === 'failed' &&
    String(paymentEntity.order_id) === String(orderId)
  ) {
    await Payment.updateOne(
      { _id: payment._id, status: 'pending' },
      { $set: { status: 'failed' } },
    );
    return { received: true, processed: true, status: 'failed' };
  }

  return { received: true, processed: false };
};

export const getPaymentsService = async (requester, query = {}) => {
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
          payments: [],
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
        payments: [],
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

  if (query.tenantId && requester?.role !== ROLES.TENANT) {
    filter.tenantId = query.tenantId;
  }

  if (query.rentId) {
    filter.rentId = query.rentId;
  }

  if (query.electricBillId) {
    filter.electricBillId = query.electricBillId;
  }

  if (query.paymentType) {
    filter.paymentType = query.paymentType;
  }

  if (query.paymentMethod) {
    filter.paymentMethod = query.paymentMethod;
  }

  if (query.status) {
    filter.status = query.status;
  }

  if (query.startDate || query.endDate) {
    filter.paymentDate = {};
    if (query.startDate) {
      filter.paymentDate.$gte = new Date(query.startDate);
    }
    if (query.endDate) {
      filter.paymentDate.$lte = new Date(query.endDate);
    }
  }

  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  const findQuery = populatePaymentQuery(Payment.find(filter))
    .sort({ paymentDate: -1, createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const [payments, total] = await Promise.all([findQuery, Payment.countDocuments(filter)]);

  return {
    payments,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getPaymentByIdService = async (paymentId, requester) => {
  if (!mongoose.isValidObjectId(paymentId)) {
    throw new ApiError(400, 'Invalid payment ID');
  }

  const payment = await populatePaymentQuery(Payment.findById(paymentId));
  if (!payment) {
    throw new ApiError(404, 'Payment not found');
  }

  if (requester?.role === ROLES.TENANT) {
    const tenantId = payment.tenantId?._id || payment.tenantId;
    const tenant = await Tenant.findById(tenantId).select('userId');
    if (!tenant || String(tenant.userId) !== String(requester._id)) {
      throw new ApiError(403, 'Access denied');
    }
    return payment;
  }

  const propertyId = payment.propertyId?._id || payment.propertyId;
  await verifyPropertyAccess(propertyId, requester);

  return payment;
};

export const updatePaymentStatusService = async (paymentId, status, requester, notes) => {
  if (!mongoose.isValidObjectId(paymentId)) {
    throw new ApiError(400, 'Invalid payment ID');
  }

  const payment = await Payment.findById(paymentId);
  if (!payment) {
    throw new ApiError(404, 'Payment not found');
  }

  await verifyPropertyAccess(payment.propertyId, requester);

  if (payment.paymentMethod === 'online') {
    throw new ApiError(400, 'Online payment status is controlled by Razorpay verification');
  }
  if (payment.status === status) {
    return payment;
  }

  if (
    (payment.status === 'pending' && !['success', 'failed'].includes(status)) ||
    (payment.status === 'success' && status !== 'refunded') ||
    ['failed', 'refunded'].includes(payment.status)
  ) {
    throw new ApiError(400, 'The requested payment status transition is not allowed');
  }

  return runInTransaction(async (session) => {
    const currentPayment = await Payment.findById(paymentId).session(session);
    if (!currentPayment) throw new ApiError(404, 'Payment not found');
    if (currentPayment.status !== payment.status) {
      throw new ApiError(409, 'Payment status changed; reload and try again');
    }

    const paymentDate = new Date();
    if (status === 'success' && currentPayment.rentId) {
      await applyPaymentToRent(currentPayment.rentId, currentPayment.amount, paymentDate, session);
    } else if (status === 'refunded' && currentPayment.rentId) {
      await reversePaymentFromRent(currentPayment.rentId, currentPayment.amount, session);
    }
    if (status === 'success' && currentPayment.electricBillId) {
      await applyPaymentToElectricBill(
        currentPayment.electricBillId,
        currentPayment.amount,
        paymentDate,
        session,
      );
    } else if (status === 'refunded' && currentPayment.electricBillId) {
      await reversePaymentFromElectricBill(
        currentPayment.electricBillId,
        currentPayment.amount,
        session,
      );
    }

    currentPayment.status = status;
    if (status === 'success') currentPayment.paymentDate = paymentDate;
    if (notes !== undefined) currentPayment.notes = notes;
    await currentPayment.save({ session });
    return currentPayment;
  });
};
