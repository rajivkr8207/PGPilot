import express from 'express';
import { validate } from '../../config/validate.js';
import { ROLES } from '../../constants/roles.js';
import { authorizeRoles, verifyJWT } from '../../middlewares/auth.middleware.js';
import { createBed, deleteBed, getBedById, getBeds, updateBed } from './bed.controller.js';
import {
  bedIdValidator,
  createBedValidator,
  getBedsQueryValidator,
  updateBedValidator,
} from './bed.validate.js';

const bedRoute = express.Router();
const readers = [ROLES.SUPER_ADMIN, ROLES.PG_OWNER, ROLES.PG_MANAGER, ROLES.TENANT];
const managers = [ROLES.PG_OWNER, ROLES.PG_MANAGER];

bedRoute.post('/', verifyJWT, authorizeRoles(...managers), createBedValidator, validate, createBed);
bedRoute.get('/', verifyJWT, authorizeRoles(...readers), getBedsQueryValidator, validate, getBeds);
bedRoute.get('/:id', verifyJWT, authorizeRoles(...readers), bedIdValidator, validate, getBedById);
bedRoute.patch(
  '/:id',
  verifyJWT,
  authorizeRoles(...managers),
  updateBedValidator,
  validate,
  updateBed,
);
bedRoute.delete(
  '/:id',
  verifyJWT,
  authorizeRoles(...managers),
  bedIdValidator,
  validate,
  deleteBed,
);

export default bedRoute;
