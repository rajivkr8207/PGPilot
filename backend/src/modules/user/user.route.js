import express from 'express';
import { validate } from '../../config/validate.js';
import { ROLES } from '../../constants/roles.js';
import { authorizeRoles, verifyJWT } from '../../middlewares/auth.middleware.js';
import { receiveImage } from '../../middlewares/imageUpload.middleware.js';
import {
  changePassword,
  createManagerAccount,
  createOwnerAccount,
  editProfile,
  getProfile,
  getUsers,
  login,
  logout,
  refreshToken,
  updateAccount,
} from './user.controller.js';
import {
  createManagerAccountValidation,
  createOwnerAccountValidation,
  changePasswordValidation,
  getUsersQueryValidation,
  loginValidation,
  updateAccountValidation,
} from './user.validate.js';

const userRoute = express.Router();

userRoute.post('/login', loginValidation, validate, login);
userRoute.post('/refresh-token', refreshToken);
userRoute.post(
  '/owners',
  verifyJWT,
  authorizeRoles(ROLES.SUPER_ADMIN),
  createOwnerAccountValidation,
  validate,
  createOwnerAccount,
);
userRoute.post(
  '/managers',
  verifyJWT,
  authorizeRoles(ROLES.PG_OWNER),
  createManagerAccountValidation,
  validate,
  createManagerAccount,
);
userRoute.patch(
  '/accounts/:id',
  verifyJWT,
  authorizeRoles(ROLES.SUPER_ADMIN),
  updateAccountValidation,
  validate,
  updateAccount,
);

userRoute.get(
  '/',
  verifyJWT,
  authorizeRoles(ROLES.SUPER_ADMIN, ROLES.PG_OWNER),
  getUsersQueryValidation,
  validate,
  getUsers,
);
userRoute.get('/profile', verifyJWT, getProfile);
userRoute.post('/logout', verifyJWT, logout);
userRoute.patch('/change-password', verifyJWT, changePasswordValidation, validate, changePassword);
userRoute.patch('/edit-profile', verifyJWT, receiveImage, editProfile);

export default userRoute;
