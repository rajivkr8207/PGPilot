import jwt from 'jsonwebtoken';
import Config from '../config/config.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import User from '../modules/user/user.model.js';

export const verifyJWT = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  const bearerToken =
    typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : null;
  const token = req.cookies?.accessToken || bearerToken;

  if (!token) {
    throw new ApiError(401, 'Unauthorized request: Access token is missing');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, Config.jwt_access_secret);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Access token has expired');
    }
    throw new ApiError(401, 'Invalid access token');
  }

  decoded._id = decoded._id || decoded.id;
  decoded.id = decoded.id || decoded._id;
  const user = await User.findById(decoded._id).select(
    '_id role isActive isBlocked +sessionVersion',
  );
  if (!user) throw new ApiError(401, 'Access token account no longer exists');
  if (!user.isActive || user.isBlocked) {
    throw new ApiError(403, 'Account is deactivated or blocked');
  }
  if (decoded.role !== user.role || (decoded.tokenVersion || 0) !== (user.sessionVersion || 0)) {
    throw new ApiError(401, 'Access token has been revoked');
  }
  decoded.role = user.role;
  req.user = decoded;
  next();
});

export const authorizeRoles = (...roles) => {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new ApiError(
        403,
        `Access denied: Role '${req.user?.role}' is not authorized to access this resource`,
      );
    }
    next();
  };
};
