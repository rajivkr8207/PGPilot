import express from 'express';
import { validate } from '../../config/validate.js';
import { ROLES } from '../../constants/roles.js';
import { authorizeRoles, verifyJWT } from '../../middlewares/auth.middleware.js';
import {
  createDeposit,
  getDepositById,
  getDeposits,
  getDepositTransactions,
  recordDepositPayment,
  settleDeposit,
} from './deposit.controller.js';
import {
  createDepositValidator,
  depositIdValidator,
  depositPaymentValidator,
  getDepositsQueryValidator,
  settleDepositValidator,
} from './deposit.validate.js';

const depositRoute = express.Router();
const readers = [ROLES.SUPER_ADMIN, ROLES.PG_OWNER, ROLES.PG_MANAGER, ROLES.TENANT];
const managers = [ROLES.PG_OWNER, ROLES.PG_MANAGER];

depositRoute.post(
  '/',
  verifyJWT,
  authorizeRoles(...managers),
  createDepositValidator,
  validate,
  createDeposit,
);
depositRoute.get(
  '/',
  verifyJWT,
  authorizeRoles(...readers),
  getDepositsQueryValidator,
  validate,
  getDeposits,
);
depositRoute.get(
  '/:id/transactions',
  verifyJWT,
  authorizeRoles(...readers),
  depositIdValidator,
  validate,
  getDepositTransactions,
);
depositRoute.get(
  '/:id',
  verifyJWT,
  authorizeRoles(...readers),
  depositIdValidator,
  validate,
  getDepositById,
);
depositRoute.post(
  '/:id/payments',
  verifyJWT,
  authorizeRoles(...managers),
  depositPaymentValidator,
  validate,
  recordDepositPayment,
);
depositRoute.post(
  '/:id/settle',
  verifyJWT,
  authorizeRoles(...managers),
  settleDepositValidator,
  validate,
  settleDeposit,
);

export default depositRoute;
