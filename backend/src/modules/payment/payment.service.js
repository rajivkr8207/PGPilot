import crypto from 'crypto';
import mongoose from 'mongoose';
import Payment from './payment.model.js';
import ElectricityBill from '../electricBill/electricBill.model.js';
import Property from '../property/property.model.js';
import Rent from '../rent/rent.model.js';
import User from '../user/user.model.js';
import Config from '../../config/config.js';
import { ROLES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';
import { razorPaycreateOrder } from '../../services/payment.service.js';

const populatePaymentQuery = (query) => {
  let populated = query
    .populate('organizationId', 'name status')
    .populate('propertyId', 'name city ownerId')
    .populate('rentId', 'billingMonth billingYear rentAmount paidAmount status')
    .populate('electricBillId', 'billingMonth billingYear totalAmount paidAmount status')
    .populate('receivedBy', 'name email role');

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

const validateLinkedRent = async (rentId, propertyId, tenantId, amount, checkBalance = true) => {
  if (!mongoose.isValidObjectId(rentId)) {
    throw new ApiError(400, 'Invalid rent ID');
  }

  const rent = await Rent.findById(rentId);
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

  if (checkBalance) {
    if (rent.status === 'paid') {
      throw new ApiError(400, 'Rent is already fully paid');
    }
    if (rent.paidAmount + Number(amount) > rent.rentAmount) {
      throw new ApiError(400, 'Payment amount exceeds remaining rent balance');
    }
  }

  return rent;
};

const applyPaymentToRent = async (rentId, amount, paymentDate) => {
  const rent = await Rent.findById(rentId);
  if (!rent) {
    throw new ApiError(404, 'Linked rent record not found');
  }

  const newPaidAmount = rent.paidAmount + Number(amount);
  if (newPaidAmount > rent.rentAmount) {
    throw new ApiError(400, 'Payment amount exceeds remaining rent balance');
  }

  const isFullyPaid = newPaidAmount >= rent.rentAmount;
  return Rent.findByIdAndUpdate(
    rent._id,
    {
      $set: {
        paidAmount: newPaidAmount,
        status: isFullyPaid ? 'paid' : 'partially_paid',
        paidAt: isFullyPaid ? paymentDate || new Date() : rent.paidAt,
      },
    },
    { new: true, runValidators: true },
  );
};

const reversePaymentFromRent = async (rentId, amount) => {
  const rent = await Rent.findById(rentId);
  if (!rent) return null;

  const newPaidAmount = Math.max(0, rent.paidAmount - Number(amount));
  let newStatus = 'pending';
  if (newPaidAmount >= rent.rentAmount) {
    newStatus = 'paid';
  } else if (newPaidAmount > 0) {
    newStatus = 'partially_paid';
  }

  return Rent.findByIdAndUpdate(
    rent._id,
    {
      $set: {
        paidAmount: newPaidAmount,
        status: rent.status === 'cancelled' ? 'cancelled' : newStatus,
        paidAt: newStatus === 'paid' ? rent.paidAt : null,
      },
    },
    { new: true, runValidators: true },
  );
};

const validateLinkedElectricBill = async (
  electricBillId,
  propertyId,
  tenantId,
  amount,
  checkBalance = true,
) => {
  if (!mongoose.isValidObjectId(electricBillId)) {
    throw new ApiError(400, 'Invalid electricity bill ID');
  }
  const bill = await ElectricityBill.findById(electricBillId);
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
  if (checkBalance) {
    if (bill.status === 'paid') throw new ApiError(400, 'Electricity bill is already fully paid');
    if (bill.paidAmount + Number(amount) > bill.totalAmount) {
      throw new ApiError(400, 'Payment amount exceeds the remaining electricity bill balance');
    }
  }
  return bill;
};

const applyPaymentToElectricBill = async (electricBillId, amount, paymentDate) => {
  const bill = await ElectricityBill.findById(electricBillId);
  if (!bill) throw new ApiError(404, 'Linked electricity bill not found');
  if (bill.status === 'cancelled') throw new ApiError(400, 'Cannot pay a cancelled electricity bill');
  const newPaidAmount = bill.paidAmount + Number(amount);
  if (newPaidAmount > bill.totalAmount) {
    throw new ApiError(400, 'Payment amount exceeds the remaining electricity bill balance');
  }
  const isFullyPaid = newPaidAmount >= bill.totalAmount;
  return ElectricityBill.findByIdAndUpdate(
    bill._id,
    {
      $set: {
        paidAmount: newPaidAmount,
        status: isFullyPaid ? 'paid' : 'partially_paid',
        paidAt: isFullyPaid ? paymentDate || new Date() : bill.paidAt,
      },
    },
    { new: true, runValidators: true },
  );
};

const reversePaymentFromElectricBill = async (electricBillId, amount) => {
  const bill = await ElectricityBill.findById(electricBillId);
  if (!bill) return null;
  const newPaidAmount = Math.max(0, bill.paidAmount - Number(amount));
  const status = newPaidAmount === 0 ? 'pending' : 'partially_paid';
  return ElectricityBill.findByIdAndUpdate(
    bill._id,
    {
      $set: {
        paidAmount: newPaidAmount,
        status: bill.status === 'cancelled' ? 'cancelled' : status,
        paidAt: null,
      },
    },
    { new: true, runValidators: true },
  );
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
  const amount = Number(payload.amount);
  const status = payload.status || 'success';

  if (payload.rentId) {
    if (payload.electricBillId) {
      throw new ApiError(400, 'A payment cannot be linked to both rent and electricity bill');
    }
    await validateLinkedRent(
      payload.rentId,
      property._id,
      payload.tenantId,
      amount,
      status === 'success',
    );
  }
  if (payload.electricBillId) {
    if (payload.paymentType !== 'electricity') {
      throw new ApiError(400, 'Electricity bill payments must use the electricity payment type');
    }
    await validateLinkedElectricBill(
      payload.electricBillId,
      property._id,
      payload.tenantId,
      amount,
      status === 'success',
    );
  }

  if (payload.transactionId) {
    const existingTxn = await Payment.findOne({ transactionId: payload.transactionId.trim() });
    if (existingTxn) {
      throw new ApiError(409, 'A payment with this transaction ID already exists');
    }
  }

  const payment = await Payment.create({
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
  });

  if (status === 'success' && payment.rentId) {
    try {
      await applyPaymentToRent(payment.rentId, payment.amount, payment.paymentDate);
    } catch (error) {
      await Payment.findByIdAndDelete(payment._id);
      throw error;
    }
  }
  if (status === 'success' && payment.electricBillId) {
    try {
      await applyPaymentToElectricBill(payment.electricBillId, payment.amount, payment.paymentDate);
    } catch (error) {
      await Payment.findByIdAndDelete(payment._id);
      throw error;
    }
  }

  return payment;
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
    if (payload.tenantId && String(payload.tenantId) !== String(requester._id)) {
      throw new ApiError(403, 'Access denied: Cannot create payment order for another tenant');
    }
    tenantId = requester._id;
  } else {
    property = await verifyPropertyAccess(payload.propertyId, requester);
    if (!payload.tenantId) {
      throw new ApiError(400, 'Tenant ID is required');
    }
    tenantId = payload.tenantId;
  }

  const amount = Number(payload.amount);

  if (payload.rentId && payload.electricBillId) {
    throw new ApiError(400, 'A payment cannot be linked to both rent and electricity bill');
  }
  if (payload.rentId) {
    await validateLinkedRent(payload.rentId, property._id, tenantId, amount, true);
  }
  if (payload.electricBillId) {
    if (payload.paymentType !== 'electricity') {
      throw new ApiError(400, 'Electricity bill payments must use the electricity payment type');
    }
    await validateLinkedElectricBill(payload.electricBillId, property._id, tenantId, amount, true);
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
    transactionId: order.id,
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

  const payment = await Payment.findOne({ transactionId: razorpay_order_id });
  if (!payment) {
    throw new ApiError(404, 'Payment order not found');
  }

  if (requester?.role === ROLES.TENANT && String(payment.tenantId) !== String(requester._id)) {
    throw new ApiError(403, 'Access denied');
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
    await Payment.findByIdAndUpdate(payment._id, {
      $set: { status: 'failed' },
    });
    throw new ApiError(400, 'Invalid Razorpay payment signature');
  }

  const paymentDate = new Date();
  if (payment.rentId) {
    await applyPaymentToRent(payment.rentId, payment.amount, paymentDate);
  }
  if (payment.electricBillId) {
    await applyPaymentToElectricBill(payment.electricBillId, payment.amount, paymentDate);
  }

  return Payment.findByIdAndUpdate(
    payment._id,
    {
      $set: {
        status: 'success',
        transactionId: razorpay_payment_id,
        paymentDate,
      },
    },
    { new: true, runValidators: true },
  );
};

export const handleRazorpayWebhookService = async (rawBody, body, signature) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || Config.razorpay_key_secret;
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
    $or: [{ transactionId: orderId }, ...(paymentId ? [{ transactionId: paymentId }] : [])],
  });

  if (!payment) {
    return { received: true, processed: false };
  }

  if (event === 'payment.captured' || event === 'order.paid') {
    if (payment.status !== 'success') {
      const paymentDate = new Date();
      if (payment.rentId) {
        await applyPaymentToRent(payment.rentId, payment.amount, paymentDate);
      }
      if (payment.electricBillId) {
        await applyPaymentToElectricBill(payment.electricBillId, payment.amount, paymentDate);
      }
      await Payment.findByIdAndUpdate(payment._id, {
        $set: {
          status: 'success',
          ...(paymentId ? { transactionId: paymentId } : {}),
          paymentDate,
        },
      });
    }
    return { received: true, processed: true, status: 'success' };
  }

  if (event === 'payment.failed' && payment.status === 'pending') {
    await Payment.findByIdAndUpdate(payment._id, {
      $set: { status: 'failed' },
    });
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
    if (String(tenantId) !== String(requester._id)) {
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

  if (payment.status === status) {
    return payment;
  }

  if (payment.status === 'refunded') {
    throw new ApiError(400, 'Refunded payment status cannot be changed');
  }

  const paymentDate = new Date();

  if (status === 'success' && payment.status !== 'success' && payment.rentId) {
    await applyPaymentToRent(payment.rentId, payment.amount, paymentDate);
  } else if (status === 'refunded' && payment.status === 'success' && payment.rentId) {
    await reversePaymentFromRent(payment.rentId, payment.amount);
  }
  if (status === 'success' && payment.status !== 'success' && payment.electricBillId) {
    await applyPaymentToElectricBill(payment.electricBillId, payment.amount, paymentDate);
  } else if (status === 'refunded' && payment.status === 'success' && payment.electricBillId) {
    await reversePaymentFromElectricBill(payment.electricBillId, payment.amount);
  }

  const updateFields = {
    status,
    ...(status === 'success' ? { paymentDate } : {}),
    ...(notes !== undefined ? { notes } : {}),
  };

  return Payment.findByIdAndUpdate(
    paymentId,
    { $set: updateFields },
    { new: true, runValidators: true },
  );
};
