import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  createPaymentService,
  createRazorpayOrderService,
  getPaymentByIdService,
  getPaymentsService,
  handleRazorpayWebhookService,
  updatePaymentStatusService,
  verifyRazorpayPaymentService,
} from './payment.service.js';

const createPayment = asyncHandler(async (req, res) => {
  const payment = await createPaymentService(req.user, req.body);

  return res.status(201).json(new ApiResponse(201, payment, 'Payment recorded successfully'));
});

const createRazorpayOrder = asyncHandler(async (req, res) => {
  const data = await createRazorpayOrderService(req.user, req.body);

  return res.status(201).json(new ApiResponse(201, data, 'Razorpay order created successfully'));
});

const verifyRazorpayPayment = asyncHandler(async (req, res) => {
  const payment = await verifyRazorpayPaymentService(req.user, req.body);

  return res.status(200).json(new ApiResponse(200, payment, 'Payment verified successfully'));
});

const handleRazorpayWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  const result = await handleRazorpayWebhookService(req.rawBody, req.body, signature);

  return res.status(200).json(new ApiResponse(200, result, 'Webhook processed successfully'));
});

const getPayments = asyncHandler(async (req, res) => {
  const result = await getPaymentsService(req.user, req.query);

  return res.status(200).json(new ApiResponse(200, result, 'Payments fetched successfully'));
});

const getPaymentById = asyncHandler(async (req, res) => {
  const payment = await getPaymentByIdService(req.params.id, req.user);

  return res.status(200).json(new ApiResponse(200, payment, 'Payment fetched successfully'));
});

const updatePaymentStatus = asyncHandler(async (req, res) => {
  const payment = await updatePaymentStatusService(
    req.params.id,
    req.body.status,
    req.user,
    req.body.notes,
  );

  return res.status(200).json(new ApiResponse(200, payment, 'Payment status updated successfully'));
});

export {
  createPayment,
  createRazorpayOrder,
  verifyRazorpayPayment,
  handleRazorpayWebhook,
  getPayments,
  getPaymentById,
  updatePaymentStatus,
};
