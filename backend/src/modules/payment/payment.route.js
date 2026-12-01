import express from 'express';
import { validate } from '../../config/validate.js';
import { ROLES } from '../../constants/roles.js';
import { authorizeRoles, verifyJWT } from '../../middlewares/auth.middleware.js';
import {
  createPayment,
  createRazorpayOrder,
  getPaymentById,
  getPayments,
  handleRazorpayWebhook,
  updatePaymentStatus,
  verifyRazorpayPayment,
} from './payment.controller.js';
import {
  createPaymentValidator,
  createRazorpayOrderValidator,
  getPaymentsQueryValidator,
  paymentIdValidator,
  updatePaymentStatusValidator,
  verifyRazorpayPaymentValidator,
} from './payment.validate.js';

const paymentRoute = express.Router();

// Razorpay Webhook (verified via x-razorpay-signature)
paymentRoute.post('/webhook', handleRazorpayWebhook);

// Online Razorpay Flow
paymentRoute.post(
  '/create-order',
  verifyJWT,
  authorizeRoles(ROLES.PG_OWNER, ROLES.PG_MANAGER, ROLES.TENANT),
  createRazorpayOrderValidator,
  validate,
  createRazorpayOrder,
);
paymentRoute.post(
  '/verify',
  verifyJWT,
  authorizeRoles(ROLES.PG_OWNER, ROLES.PG_MANAGER, ROLES.TENANT),
  verifyRazorpayPaymentValidator,
  validate,
  verifyRazorpayPayment,
);

// Manual / Offline Payment Recording
paymentRoute.post(
  '/',
  verifyJWT,
  authorizeRoles(ROLES.PG_OWNER, ROLES.PG_MANAGER),
  createPaymentValidator,
  validate,
  createPayment,
);

// Read & Status
paymentRoute.get(
  '/',
  verifyJWT,
  authorizeRoles(ROLES.SUPER_ADMIN, ROLES.PG_OWNER, ROLES.PG_MANAGER, ROLES.TENANT),
  getPaymentsQueryValidator,
  validate,
  getPayments,
);
paymentRoute.get(
  '/:id',
  verifyJWT,
  authorizeRoles(ROLES.SUPER_ADMIN, ROLES.PG_OWNER, ROLES.PG_MANAGER, ROLES.TENANT),
  paymentIdValidator,
  validate,
  getPaymentById,
);
paymentRoute.patch(
  '/:id/status',
  verifyJWT,
  authorizeRoles(ROLES.PG_OWNER, ROLES.PG_MANAGER),
  updatePaymentStatusValidator,
  validate,
  updatePaymentStatus,
);

export default paymentRoute;
