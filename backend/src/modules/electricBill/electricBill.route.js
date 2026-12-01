import express from 'express';
import { validate } from '../../config/validate.js';
import { ROLES } from '../../constants/roles.js';
import { authorizeRoles, verifyJWT } from '../../middlewares/auth.middleware.js';
import {
  cancelElectricBill,
  createElectricBill,
  deleteElectricBill,
  getElectricBillById,
  getElectricBills,
  updateElectricBill,
} from './electricBill.controller.js';
import {
  createElectricBillValidator,
  electricBillIdValidator,
  getElectricBillsQueryValidator,
  updateElectricBillValidator,
} from './electricBill.validate.js';

const electricBillRoute = express.Router();
const readers = [ROLES.SUPER_ADMIN, ROLES.PG_OWNER, ROLES.PG_MANAGER, ROLES.TENANT];
const managers = [ROLES.PG_OWNER, ROLES.PG_MANAGER];

electricBillRoute.post(
  '/',
  verifyJWT,
  authorizeRoles(...managers),
  createElectricBillValidator,
  validate,
  createElectricBill,
);
electricBillRoute.get(
  '/',
  verifyJWT,
  authorizeRoles(...readers),
  getElectricBillsQueryValidator,
  validate,
  getElectricBills,
);
electricBillRoute.get(
  '/:id',
  verifyJWT,
  authorizeRoles(...readers),
  electricBillIdValidator,
  validate,
  getElectricBillById,
);
electricBillRoute.patch(
  '/:id',
  verifyJWT,
  authorizeRoles(...managers),
  updateElectricBillValidator,
  validate,
  updateElectricBill,
);
electricBillRoute.patch(
  '/:id/cancel',
  verifyJWT,
  authorizeRoles(...managers),
  electricBillIdValidator,
  validate,
  cancelElectricBill,
);
electricBillRoute.delete(
  '/:id',
  verifyJWT,
  authorizeRoles(...managers),
  electricBillIdValidator,
  validate,
  deleteElectricBill,
);

export default electricBillRoute;
