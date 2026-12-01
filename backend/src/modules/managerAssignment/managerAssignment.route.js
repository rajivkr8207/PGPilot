import express from 'express';
import { validate } from '../../config/validate.js';
import { ROLES } from '../../constants/roles.js';
import { authorizeRoles, verifyJWT } from '../../middlewares/auth.middleware.js';
import {
  createManagerAssignment,
  getManagerAssignmentById,
  getManagerAssignments,
  updateManagerAssignment,
} from './managerAssignment.controller.js';
import {
  createManagerAssignmentValidator,
  getManagerAssignmentsQueryValidator,
  managerAssignmentIdValidator,
  updateManagerAssignmentValidator,
} from './managerAssignment.validate.js';

const managerAssignmentRoute = express.Router();

managerAssignmentRoute.post(
  '/',
  verifyJWT,
  authorizeRoles(ROLES.PG_OWNER, ROLES.SUPER_ADMIN),
  createManagerAssignmentValidator,
  validate,
  createManagerAssignment,
);
managerAssignmentRoute.get(
  '/',
  verifyJWT,
  authorizeRoles(ROLES.PG_OWNER, ROLES.PG_MANAGER, ROLES.SUPER_ADMIN),
  getManagerAssignmentsQueryValidator,
  validate,
  getManagerAssignments,
);
managerAssignmentRoute.get(
  '/:id',
  verifyJWT,
  authorizeRoles(ROLES.PG_OWNER, ROLES.PG_MANAGER, ROLES.SUPER_ADMIN),
  managerAssignmentIdValidator,
  validate,
  getManagerAssignmentById,
);
managerAssignmentRoute.patch(
  '/:id',
  verifyJWT,
  authorizeRoles(ROLES.PG_OWNER, ROLES.SUPER_ADMIN),
  updateManagerAssignmentValidator,
  validate,
  updateManagerAssignment,
);

export default managerAssignmentRoute;
