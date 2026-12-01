import express from 'express';
import { validate } from '../../config/validate.js';
import { ROLES } from '../../constants/roles.js';
import { authorizeRoles, verifyJWT } from '../../middlewares/auth.middleware.js';
import {
  createProperty,
  deleteProperty,
  getAllProperties,
  getMyProperties,
  getPropertyById,
  updateProperty,
  updatePropertyStatus,
} from './property.controller.js';
import {
  createPropertyValidator,
  getPropertiesQueryValidator,
  propertyIdValidator,
  updatePropertyStatusValidator,
  updatePropertyValidator,
} from './property.validate.js';

const propertyRoute = express.Router();

// PG Owner
propertyRoute.post(
  '/',
  verifyJWT,
  authorizeRoles(ROLES.PG_OWNER),
  createPropertyValidator,
  validate,
  createProperty,
);
propertyRoute.get(
  '/my',
  verifyJWT,
  authorizeRoles(ROLES.PG_OWNER),
  getPropertiesQueryValidator,
  validate,
  getMyProperties,
);

// Super Admin
propertyRoute.get(
  '/',
  verifyJWT,
  authorizeRoles(ROLES.SUPER_ADMIN),
  getPropertiesQueryValidator,
  validate,
  getAllProperties,
);

// Shared (Super Admin or Property Owner)
propertyRoute.get(
  '/:id',
  verifyJWT,
  authorizeRoles(ROLES.SUPER_ADMIN, ROLES.PG_OWNER),
  propertyIdValidator,
  validate,
  getPropertyById,
);
propertyRoute.patch(
  '/:id/status',
  verifyJWT,
  authorizeRoles(ROLES.SUPER_ADMIN, ROLES.PG_OWNER),
  updatePropertyStatusValidator,
  validate,
  updatePropertyStatus,
);

// PG Owner only
propertyRoute.patch(
  '/:id',
  verifyJWT,
  authorizeRoles(ROLES.PG_OWNER),
  updatePropertyValidator,
  validate,
  updateProperty,
);
propertyRoute.delete(
  '/:id',
  verifyJWT,
  authorizeRoles(ROLES.PG_OWNER),
  propertyIdValidator,
  validate,
  deleteProperty,
);

export default propertyRoute;
