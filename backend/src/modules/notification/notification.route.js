import express from 'express';
import { validate } from '../../config/validate.js';
import { ROLES } from '../../constants/roles.js';
import { authorizeRoles, verifyJWT } from '../../middlewares/auth.middleware.js';
import {
  getNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from './notification.controller.js';
import {
  getNotificationsQueryValidator,
  notificationIdValidator,
} from './notification.validate.js';

const notificationRoute = express.Router();

notificationRoute.get(
  '/',
  verifyJWT,
  authorizeRoles(ROLES.TENANT),
  getNotificationsQueryValidator,
  validate,
  getNotifications,
);
notificationRoute.patch(
  '/read-all',
  verifyJWT,
  authorizeRoles(ROLES.TENANT),
  markAllNotificationsAsRead,
);
notificationRoute.patch(
  '/:id/read',
  verifyJWT,
  authorizeRoles(ROLES.TENANT),
  notificationIdValidator,
  validate,
  markNotificationAsRead,
);

export default notificationRoute;
