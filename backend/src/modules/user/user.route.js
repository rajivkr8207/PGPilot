import express from 'express';
import { validate } from '../../config/validate.js';
import { verifyJWT } from '../../middlewares/auth.middleware.js';
import { receiveImage } from '../../middlewares/imageUpload.middleware.js';
import {
  changePassword,
  editProfile,
  getProfile,
  login,
  logout,
  refreshToken,
} from './user.controller.js';
import {
  changePasswordValidation,
  loginValidation,
  refreshTokenValidation,
} from './user.validate.js';

const userRoute = express.Router();

userRoute.post('/login', loginValidation, validate, login);
userRoute.post('/refresh-token', refreshTokenValidation, validate, refreshToken);

userRoute.get('/profile', verifyJWT, getProfile);
userRoute.post('/logout', verifyJWT, logout);
userRoute.patch('/change-password', verifyJWT, changePasswordValidation, validate, changePassword);
userRoute.patch('/edit-profile', verifyJWT, receiveImage, editProfile);

export default userRoute;
