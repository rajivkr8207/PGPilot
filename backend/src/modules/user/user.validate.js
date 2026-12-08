import { body, param } from 'express-validator';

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

export const createOwnerAccountValidation = [
  ...accountDetailsValidation('owner'),
  body('organization').isObject().withMessage('Organization must be an object'),
  body('organization.name').trim().isLength({ min: 3, max: 100 }),
  body('organization.phone')
    .trim()
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Organization phone must be a valid Indian mobile number'),
  body('organization.email').optional({ values: 'falsy' }).trim().isEmail().normalizeEmail(),
  body('organization.address').optional().trim().isLength({ max: 300 }),
  body('organization.city').optional().trim().isLength({ max: 100 }),
  body('organization.state').optional().trim().isLength({ max: 100 }),
  body('organization.pincode')
    .optional()
    .matches(/^\d{6}$/)
    .withMessage('Organization pincode must be 6 digits'),
  body('property').isObject().withMessage('Initial property must be an object'),
  body('property.name').trim().notEmpty().withMessage('Property name is required'),
  body('property.address').trim().notEmpty().withMessage('Property address is required'),
  body('property.city').trim().notEmpty().withMessage('Property city is required'),
  body('property.state').trim().notEmpty().withMessage('Property state is required'),
  body('property.pincode').trim().notEmpty().withMessage('Property pincode is required'),
  body('property.contactNumber')
    .trim()
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Property contact number must be a valid Indian mobile number'),
  body('property.genderType').optional().isIn(['boys', 'girls', 'co_living']),
  body('property.totalFloors').optional().isInt({ min: 1 }).toInt(),
  body('property.description').optional().trim().isLength({ max: 1000 }),
];

export const createManagerAccountValidation = [
  ...accountDetailsValidation('manager'),
  body('propertyIds').isArray({ min: 1 }).withMessage('At least one property must be assigned'),
  body('propertyIds.*').isMongoId().withMessage('Every property ID must be valid'),
];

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
  body().custom((value) => {
    if (
      value?.name === undefined &&
      value?.username === undefined &&
      value?.isActive === undefined &&
      value?.isBlocked === undefined
    ) {
      throw new Error('Provide at least one account field to update');
    }
    return true;
  }),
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

export const refreshTokenValidation = [
  body('refreshToken')
    .optional()
    .isString()
    .withMessage('Refresh token must be a string')
    .trim()
    .notEmpty()
    .withMessage('Refresh token cannot be empty'),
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
