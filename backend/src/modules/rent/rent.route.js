import express from 'express';
import { validate } from '../../config/validate.js';
import { ROLES } from '../../constants/roles.js';
import { authorizeRoles, verifyJWT } from '../../middlewares/auth.middleware.js';
import {
  createRent,
  deleteRent,
  getRentById,
  getRents,
  recordRentPayment,
  updateRent,
  updateRentStatus,
} from './rent.controller.js';
import {
  createRentValidator,
  getRentsQueryValidator,
  recordRentPaymentValidator,
  rentIdValidator,
  updateRentStatusValidator,
  updateRentValidator,
} from './rent.validate.js';

const rentRoute = express.Router();

rentRoute.post(
  '/',
  verifyJWT,
  authorizeRoles(ROLES.PG_OWNER, ROLES.PG_MANAGER),
  createRentValidator,
  validate,
  createRent,
);

rentRoute.get(
  '/',
  verifyJWT,
  authorizeRoles(ROLES.SUPER_ADMIN, ROLES.PG_OWNER, ROLES.PG_MANAGER, ROLES.TENANT),
  getRentsQueryValidator,
  validate,
  getRents,
);

rentRoute.get(
  '/:id',
  verifyJWT,
  authorizeRoles(ROLES.SUPER_ADMIN, ROLES.PG_OWNER, ROLES.PG_MANAGER, ROLES.TENANT),
  rentIdValidator,
  validate,
  getRentById,
);

rentRoute.patch(
  '/:id',
  verifyJWT,
  authorizeRoles(ROLES.PG_OWNER, ROLES.PG_MANAGER),
  updateRentValidator,
  validate,
  updateRent,
);

rentRoute.patch(
  '/:id/pay',
  verifyJWT,
  authorizeRoles(ROLES.PG_OWNER, ROLES.PG_MANAGER),
  recordRentPaymentValidator,
  validate,
  recordRentPayment,
);

rentRoute.patch(
  '/:id/status',
  verifyJWT,
  authorizeRoles(ROLES.PG_OWNER, ROLES.PG_MANAGER),
  updateRentStatusValidator,
  validate,
  updateRentStatus,
);

rentRoute.delete(
  '/:id',
  verifyJWT,
  authorizeRoles(ROLES.PG_OWNER),
  rentIdValidator,
  validate,
  deleteRent,
);

export default rentRoute;
