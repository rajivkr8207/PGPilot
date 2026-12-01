import express from 'express';
import { validate } from '../../config/validate.js';
import { ROLES } from '../../constants/roles.js';
import { authorizeRoles, verifyJWT } from '../../middlewares/auth.middleware.js';
import {
  createRoom,
  deleteRoom,
  getRoomById,
  getRooms,
  updateRoom,
  updateRoomStatus,
} from './room.controller.js';
import {
  createRoomValidator,
  getRoomsQueryValidator,
  roomIdValidator,
  updateRoomStatusValidator,
  updateRoomValidator,
} from './room.validate.js';

const roomRoute = express.Router();

roomRoute.post(
  '/',
  verifyJWT,
  authorizeRoles(ROLES.PG_OWNER, ROLES.PG_MANAGER),
  createRoomValidator,
  validate,
  createRoom,
);

roomRoute.get(
  '/',
  verifyJWT,
  authorizeRoles(ROLES.SUPER_ADMIN, ROLES.PG_OWNER, ROLES.PG_MANAGER),
  getRoomsQueryValidator,
  validate,
  getRooms,
);

roomRoute.get(
  '/:id',
  verifyJWT,
  authorizeRoles(ROLES.SUPER_ADMIN, ROLES.PG_OWNER, ROLES.PG_MANAGER),
  roomIdValidator,
  validate,
  getRoomById,
);

roomRoute.patch(
  '/:id',
  verifyJWT,
  authorizeRoles(ROLES.PG_OWNER, ROLES.PG_MANAGER),
  updateRoomValidator,
  validate,
  updateRoom,
);

roomRoute.patch(
  '/:id/status',
  verifyJWT,
  authorizeRoles(ROLES.PG_OWNER, ROLES.PG_MANAGER),
  updateRoomStatusValidator,
  validate,
  updateRoomStatus,
);

roomRoute.delete(
  '/:id',
  verifyJWT,
  authorizeRoles(ROLES.PG_OWNER),
  roomIdValidator,
  validate,
  deleteRoom,
);

export default roomRoute;
