import express from 'express';
import { validate } from '../../config/validate.js';
import { ROLES } from '../../constants/roles.js';
import { authorizeRoles, verifyJWT } from '../../middlewares/auth.middleware.js';
import {
  createComplaint,
  getComplaintById,
  getComplaints,
  updateComplaint,
} from './Complaint.controller.js';
import {
  complaintIdValidator,
  createComplaintValidator,
  getComplaintsQueryValidator,
  updateComplaintValidator,
} from './Complaint.validate.js';

const complaintRoute = express.Router();
const readers = [ROLES.SUPER_ADMIN, ROLES.PG_OWNER, ROLES.PG_MANAGER, ROLES.TENANT];
const managers = [ROLES.PG_OWNER, ROLES.PG_MANAGER];

complaintRoute.post(
  '/',
  verifyJWT,
  authorizeRoles(ROLES.TENANT),
  createComplaintValidator,
  validate,
  createComplaint,
);
complaintRoute.get(
  '/',
  verifyJWT,
  authorizeRoles(...readers),
  getComplaintsQueryValidator,
  validate,
  getComplaints,
);
complaintRoute.get(
  '/:id',
  verifyJWT,
  authorizeRoles(...readers),
  complaintIdValidator,
  validate,
  getComplaintById,
);
complaintRoute.patch(
  '/:id',
  verifyJWT,
  authorizeRoles(...managers),
  updateComplaintValidator,
  validate,
  updateComplaint,
);

export default complaintRoute;
