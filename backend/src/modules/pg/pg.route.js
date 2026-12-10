import express from 'express';
import { validate } from '../../config/validate.js';
import { ROLES } from '../../constants/roles.js';
import { authorizeRoles, verifyJWT } from '../../middlewares/auth.middleware.js';
import { createPg, deletePg, getPgById, getPgs, updatePg } from './pg.controller.js';
import {
  createPgValidator,
  getPgsQueryValidator,
  pgIdValidator,
  updatePgValidator,
} from './pg.validate.js';

const pgRoute = express.Router();
const readers = [ROLES.SUPER_ADMIN, ROLES.PG_OWNER, ROLES.PG_MANAGER, ROLES.TENANT];
const owners = [ROLES.PG_OWNER, ROLES.SUPER_ADMIN];

pgRoute.post('/', verifyJWT, authorizeRoles(...owners), createPgValidator, validate, createPg);
pgRoute.get('/', verifyJWT, authorizeRoles(...readers), getPgsQueryValidator, validate, getPgs);
pgRoute.get('/:id', verifyJWT, authorizeRoles(...readers), pgIdValidator, validate, getPgById);
pgRoute.patch('/:id', verifyJWT, authorizeRoles(...owners), updatePgValidator, validate, updatePg);
pgRoute.delete('/:id', verifyJWT, authorizeRoles(...owners), pgIdValidator, validate, deletePg);

export default pgRoute;
