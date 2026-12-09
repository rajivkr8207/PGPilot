import express from 'express';
import { validate } from '../../config/validate.js';
import { ROLES } from '../../constants/roles.js';
import { authorizeRoles, verifyJWT } from '../../middlewares/auth.middleware.js';
import {
  createTenant,
  getMyTenantProfile,
  getTenantById,
  getTenants,
  transferTenant,
  updateTenant,
} from './tenant.controller.js';
import {
  createTenantValidator,
  getTenantsQueryValidator,
  tenantIdValidator,
  transferTenantValidator,
  updateTenantValidator,
} from './tenant.validate.js';

const tenantRoute = express.Router();
const readers = [ROLES.SUPER_ADMIN, ROLES.PG_OWNER, ROLES.PG_MANAGER, ROLES.TENANT];
const managers = [ROLES.PG_OWNER, ROLES.PG_MANAGER];

tenantRoute.post(
  '/',
  verifyJWT,
  authorizeRoles(...managers),
  createTenantValidator,
  validate,
  createTenant,
);
tenantRoute.get('/me', verifyJWT, authorizeRoles(ROLES.TENANT), getMyTenantProfile);
tenantRoute.get(
  '/',
  verifyJWT,
  authorizeRoles(...readers),
  getTenantsQueryValidator,
  validate,
  getTenants,
);
tenantRoute.get(
  '/:id',
  verifyJWT,
  authorizeRoles(...readers),
  tenantIdValidator,
  validate,
  getTenantById,
);
tenantRoute.patch(
  '/:id',
  verifyJWT,
  authorizeRoles(...managers),
  updateTenantValidator,
  validate,
  updateTenant,
);
tenantRoute.post(
  '/:id/transfer',
  verifyJWT,
  authorizeRoles(...managers),
  transferTenantValidator,
  validate,
  transferTenant,
);

export default tenantRoute;
