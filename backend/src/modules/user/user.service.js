import jwt from 'jsonwebtoken';
import User from './user.model.js';
import Config from '../../config/config.js';
import { ApiError } from '../../utils/ApiError.js';
import { UploadImageToImageKit } from '../../services/image.service.js';

const sanitizeUser = (userDoc) => {
  const userObj = typeof userDoc.toObject === 'function' ? userDoc.toObject() : { ...userDoc };
  delete userObj.password;
  delete userObj.refreshToken;
  return userObj;
};

export const loginUser = async ({ email, phone, password }) => {
  const filter = email
    ? { email: email.toLowerCase().trim() }
    : { phone: String(phone || '').trim() };

  const user = await User.findOne(filter).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid credentials');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Please contact support.');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const [accessToken, refreshToken] = await Promise.all([
    user.generateAccessToken(),
    user.generateRefreshToken(),
  ]);

  const updatedUser = await User.findByIdAndUpdate(
    user._id,
    { $set: { refreshToken, lastLogin: new Date() } },
    { new: true },
  );

  return {
    user: sanitizeUser(updatedUser),
    accessToken,
    refreshToken,
  };
};

export const getUserProfile = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated');
  }

  return sanitizeUser(user);
};

export const logoutUser = async (userId) => {
  const user = await User.findByIdAndUpdate(userId, {
    $set: { refreshToken: null },
  });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  return null;
};

export const refreshAccessToken = async (incomingRefreshToken) => {
  if (!incomingRefreshToken) {
    throw new ApiError(401, 'Refresh token is missing');
  }

  if (!Config.jwt_refresh_secret) {
    throw new ApiError(500, 'JWT refresh secret is not configured on the server');
  }

  let decoded;
  try {
    decoded = jwt.verify(incomingRefreshToken, Config.jwt_refresh_secret);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Refresh token has expired');
    }
    throw new ApiError(401, 'Invalid refresh token');
  }

  const user = await User.findById(decoded._id || decoded.id).select('+refreshToken');
  if (!user) {
    throw new ApiError(401, 'Invalid refresh token');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated');
  }

  if (!user.refreshToken || user.refreshToken !== incomingRefreshToken) {
    throw new ApiError(401, 'Refresh token is expired or has been revoked');
  }

  const [accessToken, refreshToken] = await Promise.all([
    user.generateAccessToken(),
    user.generateRefreshToken(),
  ]);

  await User.findByIdAndUpdate(user._id, {
    $set: { refreshToken },
  });

  return { accessToken, refreshToken };
};

export const changeUserPassword = async (userId, { currentPassword, newPassword }) => {
  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated');
  }

  const isPasswordValid = await user.comparePassword(currentPassword);
  if (!isPasswordValid) {
    throw new ApiError(400, 'Current password is incorrect');
  }

  if (currentPassword === newPassword) {
    throw new ApiError(400, 'New password must be different from current password');
  }

  user.password = newPassword;
  await user.save();

  return null;
};

export const editUserAvatar = async (userId, file) => {
  if (!file || !file.buffer) {
    throw new ApiError(400, 'Avatar image file is required');
  }

  if (!file.mimetype?.toLowerCase().startsWith('image/')) {
    throw new ApiError(400, 'Only image files are allowed for avatar');
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated');
  }

  const uploadedImage = await UploadImageToImageKit({
    buffer: file.buffer,
    fileName: `avatar-${userId}-${Date.now()}`,
    folderPath: 'users',
  });

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { $set: { avatar: uploadedImage.url } },
    { new: true },
  );

  return sanitizeUser(updatedUser);
};
