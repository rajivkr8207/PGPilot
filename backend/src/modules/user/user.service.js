import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import User from './user.model.js';
import mongoose from 'mongoose';
import Config from '../../config/config.js';
import { ROLES, ROLE_VALUES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';
import { UploadImageToImageKit } from '../../services/image.service.js';
import ManagerAssignment from '../managerAssignment/managerAssignment.model.js';

const sanitizeUser = (userDoc) => {
  const userObj = typeof userDoc.toObject === 'function' ? userDoc.toObject() : { ...userDoc };
  delete userObj.password;
  delete userObj.refreshToken;
  delete userObj.refreshTokenHash;
  return userObj;
};

const hashRefreshToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const createUserDocument = (details, role) => ({
  name: details.name,
  username: details.username,
  email: details.email,
  phone: details.phone,
  password: details.password,
  role,
});

const duplicateAccountError = (error) => {
  if (error?.code === 11000) {
    throw new ApiError(409, 'An account with this username, email, or phone already exists');
  }
  throw error;
};

export const createOwnerAccountService = async (payload) => {
  try {
    const owner = await User.create(createUserDocument(payload.owner, ROLES.PG_OWNER));
    return { owner: sanitizeUser(owner) };
  } catch (error) {
    duplicateAccountError(error);
  }
};

export const createManagerAccountService = async (requester, payload) => {
  if (requester.role !== ROLES.PG_OWNER) {
    throw new ApiError(403, 'Only a PG owner can create manager accounts');
  }

  try {
    const manager = await User.create(createUserDocument(payload.manager, ROLES.PG_MANAGER));
    return { manager: sanitizeUser(manager) };
  } catch (error) {
    duplicateAccountError(error);
  }
};

export const updateUserByAuthorityService = async (userId, requester, payload) => {
  if (requester.role !== ROLES.SUPER_ADMIN) {
    throw new ApiError(403, 'Access denied');
  }
  if (!mongoose.isValidObjectId(userId)) throw new ApiError(400, 'Invalid user ID');
  if (String(userId) === String(requester._id)) {
    throw new ApiError(403, 'You cannot change your own name, username, or account status');
  }
  const target = await User.findById(userId);
  if (!target) throw new ApiError(404, 'User not found');
  if (target.role === ROLES.SUPER_ADMIN)
    throw new ApiError(403, 'Super Admin accounts cannot be edited here');

  const updateData = {};
  for (const field of ['name', 'username']) {
    if (payload[field] !== undefined) updateData[field] = payload[field];
  }
  if (payload.isActive !== undefined) updateData.isActive = payload.isActive;
  if (payload.isBlocked !== undefined) updateData.isBlocked = payload.isBlocked;
  if (payload.pgLimit !== undefined) {
    if (target.role !== ROLES.PG_OWNER) {
      throw new ApiError(400, 'PG limit can only be changed for PG owner accounts');
    }
    updateData.pgLimit = payload.pgLimit;
  }
  if (Object.keys(updateData).length === 0) {
    throw new ApiError(400, 'No permitted fields were provided');
  }
  try {
    const updatedUser = await User.findByIdAndUpdate(
      target._id,
      {
        $set: {
          ...updateData,
          ...(payload.isActive !== undefined || payload.isBlocked !== undefined
            ? { refreshTokenHash: null }
            : {}),
        },
        ...(payload.isActive !== undefined || payload.isBlocked !== undefined
          ? { $inc: { sessionVersion: 1 } }
          : {}),
      },
      { new: true, runValidators: true },
    );
    return sanitizeUser(updatedUser);
  } catch (error) {
    duplicateAccountError(error);
  }
};

export const getUsersService = async (requester, query = {}) => {
  const filter = {};
  if (requester?.role === ROLES.SUPER_ADMIN) {
    if (query.role && ROLE_VALUES.includes(query.role)) {
      filter.role = query.role;
    }
  } else if (requester?.role === ROLES.PG_OWNER) {
    filter.role = ROLES.PG_MANAGER;
    const assignments = await ManagerAssignment.find({
      assignedBy: requester._id,
    }).select('managerId');
    filter._id = { $in: assignments.map(({ managerId }) => managerId) };
  } else {
    throw new ApiError(403, 'Access denied');
  }

  if (query.isActive !== undefined) {
    filter.isActive = query.isActive === true || query.isActive === 'true';
  }
  if (query.isBlocked !== undefined) {
    filter.isBlocked = query.isBlocked === true || query.isBlocked === 'true';
  }
  if (query.search && query.search.trim()) {
    const escaped = String(query.search.trim()).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ name: regex }, { username: regex }, { email: regex }, { phone: regex }];
  }

  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const [users, total] = await Promise.all([
    User.find(filter)
      .select('-password -refreshToken -refreshTokenHash')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  return {
    users,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const loginUser = async ({ identifier, password }) => {
  const filter = identifier.includes('@')
    ? { email: identifier.toLowerCase().trim() }
    : identifier.match(/^\+?[0-9]{10,15}$/)
      ? { phone: String(identifier).trim() }
      : {
          username: String(identifier || '')
            .toLowerCase()
            .trim(),
        };

  const user = await User.findOne(filter).select('+password +sessionVersion');
  if (!user) {
    throw new ApiError(401, 'Invalid credentials');
  }

  if (!user.isActive || user.isBlocked) {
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
    { $set: { refreshTokenHash: hashRefreshToken(refreshToken), lastLogin: new Date() } },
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

  if (!user.isActive || user.isBlocked) {
    throw new ApiError(403, 'Account is deactivated or blocked');
  }

  return sanitizeUser(user);
};

export const logoutUser = async (userId) => {
  const user = await User.findByIdAndUpdate(userId, {
    $set: { refreshTokenHash: null },
    $inc: { sessionVersion: 1 },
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

  const user = await User.findById(decoded._id || decoded.id).select(
    '+refreshTokenHash +sessionVersion',
  );
  if (!user) {
    throw new ApiError(401, 'Invalid refresh token');
  }

  if (!user.isActive || user.isBlocked) {
    throw new ApiError(403, 'Account is deactivated or blocked');
  }

  const currentTokenHash = hashRefreshToken(incomingRefreshToken);
  if (!user.refreshTokenHash || user.refreshTokenHash !== currentTokenHash) {
    throw new ApiError(401, 'Refresh token is expired or has been revoked');
  }

  const [accessToken, refreshToken] = await Promise.all([
    user.generateAccessToken(),
    user.generateRefreshToken(),
  ]);

  const rotated = await User.findOneAndUpdate(
    {
      _id: user._id,
      refreshTokenHash: currentTokenHash,
      isActive: true,
      isBlocked: false,
    },
    { $set: { refreshTokenHash: hashRefreshToken(refreshToken) } },
    { new: true },
  );
  if (!rotated) throw new ApiError(401, 'Refresh token has already been rotated or revoked');

  return { accessToken, refreshToken };
};

export const changeUserPassword = async (userId, { currentPassword, newPassword }) => {
  const user = await User.findById(userId).select('+password +sessionVersion');
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (!user.isActive || user.isBlocked) {
    throw new ApiError(403, 'Account is deactivated or blocked');
  }

  const isPasswordValid = await user.comparePassword(currentPassword);
  if (!isPasswordValid) {
    throw new ApiError(400, 'Current password is incorrect');
  }

  if (currentPassword === newPassword) {
    throw new ApiError(400, 'New password must be different from current password');
  }

  user.password = newPassword;
  user.refreshTokenHash = null;
  user.sessionVersion = (user.sessionVersion || 0) + 1;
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

  if (!user.isActive || user.isBlocked) {
    throw new ApiError(403, 'Account is deactivated or blocked');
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
