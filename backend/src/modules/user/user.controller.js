import Config from '../../config/config.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  changeUserPassword,
  createManagerAccountService,
  createOwnerAccountService,
  editUserAvatar,
  getUserProfile,
  loginUser,
  logoutUser,
  refreshAccessToken,
  updateUserByAuthorityService,
} from './user.service.js';

const parseDurationToMs = (value, fallbackMs) => {
  if (!value) return fallbackMs;
  if (typeof value === 'number' && Number.isFinite(value)) return value * 1000;

  const match = String(value)
    .trim()
    .match(/^(\d+)(s|m|h|d)$/i);
  if (!match) return fallbackMs;

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return amount * multipliers[unit];
};

const getCookieOptions = (maxAge) => {
  const isProduction = Config.env === 'production';
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    ...(maxAge !== undefined ? { maxAge } : {}),
  };
};

const setAuthCookies = (res, accessToken, refreshToken) => {
  const accessMaxAge = parseDurationToMs(Config.jwt_access_expires_in, 15 * 60 * 1000);
  const refreshMaxAge = parseDurationToMs(Config.jwt_refresh_expires_in, 7 * 24 * 60 * 60 * 1000);

  res.cookie('accessToken', accessToken, getCookieOptions(accessMaxAge));
  res.cookie('refreshToken', refreshToken, getCookieOptions(refreshMaxAge));
};

const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await loginUser(req.body);

  setAuthCookies(res, accessToken, refreshToken);

  return res.status(200).json(new ApiResponse(200, { user }, 'Login successful'));
});

const getProfile = asyncHandler(async (req, res) => {
  const user = await getUserProfile(req.user._id);

  return res.status(200).json(new ApiResponse(200, user, 'User profile fetched successfully'));
});

const logout = asyncHandler(async (req, res) => {
  await logoutUser(req.user._id);

  const clearOptions = getCookieOptions();
  res.clearCookie('accessToken', clearOptions);
  res.clearCookie('refreshToken', clearOptions);

  return res.status(200).json(new ApiResponse(200, null, 'Logged out successfully'));
});

const refreshToken = asyncHandler(async (req, res) => {
  const incomingRefreshToken = req.cookies?.refreshToken;
  if (!incomingRefreshToken) {
    return res.status(401).json(new ApiResponse(401, null, 'Refresh token is missing'));
  }
  const { accessToken, refreshToken: newRefreshToken } =
    await refreshAccessToken(incomingRefreshToken);

  setAuthCookies(res, accessToken, newRefreshToken);

  return res.status(200).json(new ApiResponse(200, null, 'Access token refreshed successfully'));
});

const changePassword = asyncHandler(async (req, res) => {
  await changeUserPassword(req.user._id, req.body);
  const clearOptions = getCookieOptions();
  res.clearCookie('accessToken', clearOptions);
  res.clearCookie('refreshToken', clearOptions);

  return res.status(200).json(new ApiResponse(200, null, 'Password changed successfully'));
});

const editProfile = asyncHandler(async (req, res) => {
  const updatedUser = await editUserAvatar(req.user._id, req.file);

  return res.status(200).json(new ApiResponse(200, updatedUser, 'Avatar updated successfully'));
});

const createOwnerAccount = asyncHandler(async (req, res) => {
  const result = await createOwnerAccountService(req.body);
  return res.status(201).json(new ApiResponse(201, result, 'Owner account created successfully'));
});

const createManagerAccount = asyncHandler(async (req, res) => {
  const result = await createManagerAccountService(req.user, req.body);
  return res.status(201).json(new ApiResponse(201, result, 'Manager account created successfully'));
});

const updateAccount = asyncHandler(async (req, res) => {
  const user = await updateUserByAuthorityService(req.params.id, req.user, req.body);
  return res.status(200).json(new ApiResponse(200, user, 'Account updated successfully'));
});

export {
  login,
  getProfile,
  logout,
  refreshToken,
  changePassword,
  editProfile,
  createOwnerAccount,
  createManagerAccount,
  updateAccount,
};
