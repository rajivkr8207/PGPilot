import { body, param, query } from 'express-validator';
import { ROLE_VALUES } from '../../constants/roles.js';

const accountDetailsValidation = (path) => [
  body(path).isObject().withMessage(`${path} must be an object`),
  body(`${path}.name`)
    .trim()
    .isLength({ min: 3, max: 50 })
    .withMessage(`${path} name must be between 3 and 50 characters`),
  body(`${path}.username`)
    .trim()
    .isLength({ min: 3, max: 30 })
    .matches(/^[a-zA-Z0-9._-]+$/)
    .withMessage(`${path} username must be 3-30 letters, numbers, dots, underscores, or hyphens`),
  body(`${path}.email`).optional({ values: 'falsy' }).trim().isEmail().normalizeEmail(),
  body(`${path}.phone`)
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^[6-9]\d{9}$/)
    .withMessage(`${path} phone must be a valid Indian mobile number`),
  body(path).custom((account) => {
    if (!account?.email && !account?.phone) {
      throw new Error(`${path} must include an email address or phone number`);
    }
    return true;
  }),
  body(`${path}.password`)
    .isString()
    .isLength({ min: 8 })
    .withMessage(`${path} password must be at least 8 characters long`),
];

export const createOwnerAccountValidation = accountDetailsValidation('owner');

export const createManagerAccountValidation = accountDetailsValidation('manager');

export const updateAccountValidation = [
  param('id').isMongoId().withMessage('Invalid user ID'),
  body('name').optional().trim().isLength({ min: 3, max: 50 }),
  body('username')
    .optional()
    .trim()
    .isLength({ min: 3, max: 30 })
    .matches(/^[a-zA-Z0-9._-]+$/),
  body('isActive').optional().isBoolean().toBoolean(),
  body('isBlocked').optional().isBoolean().toBoolean(),
  body('pgLimit').optional().isInt({ min: 1, max: 100 }).toInt(),
  body().custom((value) => {
    if (
      value?.name === undefined &&
      value?.username === undefined &&
      value?.isActive === undefined &&
      value?.isBlocked === undefined &&
      value?.pgLimit === undefined
    ) {
      throw new Error('Provide at least one account field to update');
    }
    return true;
  }),
];

export const getUsersQueryValidation = [
  query('role').optional().isIn(ROLE_VALUES).withMessage('Invalid role'),
  query('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
  query('isBlocked').optional().isBoolean().withMessage('isBlocked must be a boolean'),
  query('search').optional().trim().isString(),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be positive').toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),
];

export const loginValidation = [
  body('identifier')
    .isString()
    .withMessage('Username, email, or phone is required')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Username, email, or phone is required')
    .bail()
    .custom((identifier) => {
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);
      const isPhone = /^\+?[0-9]{10,15}$/.test(identifier);
      const isUsername = /^[a-zA-Z0-9._-]{3,30}$/.test(identifier);

      if (!isEmail && !isPhone && !isUsername) {
        throw new Error('Please provide a valid username, email, or phone number');
      }
      return true;
    }),
  body('password')
    .isString()
    .withMessage('Password must be a string')
    .bail()
    .notEmpty()
    .withMessage('Password is required'),
];

export const changePasswordValidation = [
  body('currentPassword')
    .isString()
    .withMessage('Current password must be a string')
    .bail()
    .notEmpty()
    .withMessage('Current password is required'),
  body('newPassword')
    .isString()
    .withMessage('New password must be a string')
    .bail()
    .notEmpty()
    .withMessage('New password is required')
    .bail()
    .isLength({ min: 8 })
    .withMessage('New password must be at least 8 characters long')
    .custom((value, { req }) => {
      if (value && value === req.body?.currentPassword) {
        throw new Error('New password must be different from current password');
      }
      return true;
    }),
];
