import express from 'express';
import { validate } from '../../config/validate.js';
import { ROLES } from '../../constants/roles.js';
import { authorizeRoles, verifyJWT } from '../../middlewares/auth.middleware.js';
import {
  createFoodMenu,
  deleteFoodMenu,
  getFoodMenuById,
  getFoodMenus,
  updateFoodMenu,
} from './foodMenu.controller.js';
import {
  createFoodMenuValidator,
  foodMenuIdValidator,
  getFoodMenusQueryValidator,
  updateFoodMenuValidator,
} from './foodMenu.validate.js';

const foodMenuRoute = express.Router();
const readers = [ROLES.SUPER_ADMIN, ROLES.PG_OWNER, ROLES.PG_MANAGER, ROLES.TENANT];
const managers = [ROLES.PG_OWNER, ROLES.PG_MANAGER];

foodMenuRoute.post(
  '/',
  verifyJWT,
  authorizeRoles(...managers),
  createFoodMenuValidator,
  validate,
  createFoodMenu,
);
foodMenuRoute.get(
  '/',
  verifyJWT,
  authorizeRoles(...readers),
  getFoodMenusQueryValidator,
  validate,
  getFoodMenus,
);
foodMenuRoute.get(
  '/:id',
  verifyJWT,
  authorizeRoles(...readers),
  foodMenuIdValidator,
  validate,
  getFoodMenuById,
);
foodMenuRoute.patch(
  '/:id',
  verifyJWT,
  authorizeRoles(...managers),
  updateFoodMenuValidator,
  validate,
  updateFoodMenu,
);
foodMenuRoute.delete(
  '/:id',
  verifyJWT,
  authorizeRoles(...managers),
  foodMenuIdValidator,
  validate,
  deleteFoodMenu,
);

export default foodMenuRoute;
