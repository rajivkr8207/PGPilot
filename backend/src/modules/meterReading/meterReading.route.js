import express from 'express';
import { validate } from '../../config/validate.js';
import { ROLES } from '../../constants/roles.js';
import { authorizeRoles, verifyJWT } from '../../middlewares/auth.middleware.js';
import {
  createMeterReading,
  deleteMeterReading,
  getMeterReadingById,
  getMeterReadings,
  updateMeterReading,
} from './meterReading.controller.js';
import {
  createMeterReadingValidator,
  getMeterReadingsQueryValidator,
  meterReadingIdValidator,
  updateMeterReadingValidator,
} from './meterReading.validate.js';

const meterReadingRoute = express.Router();
const readers = [ROLES.SUPER_ADMIN, ROLES.PG_OWNER, ROLES.PG_MANAGER, ROLES.TENANT];
const managers = [ROLES.PG_OWNER, ROLES.PG_MANAGER];

meterReadingRoute.post(
  '/',
  verifyJWT,
  authorizeRoles(...managers),
  createMeterReadingValidator,
  validate,
  createMeterReading,
);
meterReadingRoute.get(
  '/',
  verifyJWT,
  authorizeRoles(...readers),
  getMeterReadingsQueryValidator,
  validate,
  getMeterReadings,
);
meterReadingRoute.get(
  '/:id',
  verifyJWT,
  authorizeRoles(...readers),
  meterReadingIdValidator,
  validate,
  getMeterReadingById,
);
meterReadingRoute.patch(
  '/:id',
  verifyJWT,
  authorizeRoles(...managers),
  updateMeterReadingValidator,
  validate,
  updateMeterReading,
);
meterReadingRoute.delete(
  '/:id',
  verifyJWT,
  authorizeRoles(...managers),
  meterReadingIdValidator,
  validate,
  deleteMeterReading,
);

export default meterReadingRoute;
