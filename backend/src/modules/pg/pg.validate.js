import { body, param, query } from 'express-validator';

const PG_TYPES = ['BOYS', 'GIRLS', 'CO_LIVING'];

export const createPgValidator = [
  body('ownerId').optional().isMongoId().withMessage('Invalid owner ID'),

  body('name')
    .trim()
    .notEmpty()
    .withMessage('PG name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('PG name must be between 2 and 100 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),

  body('pgType')
    .notEmpty()
    .withMessage('PG type is required')
    .isIn(PG_TYPES)
    .withMessage('PG type must be BOYS, GIRLS, or CO_LIVING'),

  body('contactNumber')
    .trim()
    .notEmpty()
    .withMessage('Contact number is required')
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Please enter a valid 10-digit Indian mobile number'),

  body('alternateNumber')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Please enter a valid 10-digit Indian mobile number'),

  body('email')
    .optional({ values: 'falsy' })
    .trim()
    .isEmail()
    .withMessage('Please enter a valid email address')
    .normalizeEmail(),

  body('address').isObject().withMessage('Address is required'),
  body('address.street').optional().trim().isLength({ max: 200 }),
  body('address.area').optional().trim().isLength({ max: 100 }),
  body('address.city').trim().notEmpty().withMessage('City is required').isLength({ max: 100 }),
  body('address.state').trim().notEmpty().withMessage('State is required').isLength({ max: 100 }),
  body('address.pincode')
    .trim()
    .notEmpty()
    .withMessage('Pincode is required')
    .matches(/^\d{6}$/)
    .withMessage('Pincode must be a 6-digit number'),
  body('address.googleMapLink')
    .optional({ values: 'falsy' })
    .trim()
    .isURL()
    .withMessage('Invalid map link'),

  body('ownerBankDetails').optional().isObject().withMessage('Bank details must be an object'),
  body('ownerBankDetails.accountHolderName').optional().trim().isLength({ max: 100 }),
  body('ownerBankDetails.accountNumber').optional().trim().isLength({ max: 30 }),
  body('ownerBankDetails.ifscCode').optional({ values: 'falsy' }).trim().isLength({ max: 20 }),
  body('ownerBankDetails.upiId').optional({ values: 'falsy' }).trim().isLength({ max: 100 }),

  body('amenities').optional().isArray().withMessage('Amenities must be an array'),
  body('amenities.*')
    .optional()
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Amenity cannot be empty'),

  body('rules').optional().isArray().withMessage('Rules must be an array'),
  body('rules.*').optional().isString().trim().notEmpty().withMessage('Rule cannot be empty'),

  body('totalFloors')
    .optional()
    .isInt({ min: 0, max: 100 })
    .withMessage('Total floors must be between 0 and 100')
    .toInt(),

  body('images').optional().isArray().withMessage('Images must be an array'),
  body('images.*').optional().isString().trim().notEmpty().withMessage('Image URL cannot be empty'),

  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean').toBoolean(),
];

export const updatePgValidator = [
  param('id').isMongoId().withMessage('Invalid PG ID'),

  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('PG name cannot be empty')
    .isLength({ min: 2, max: 100 })
    .withMessage('PG name must be between 2 and 100 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),

  body('pgType').optional().isIn(PG_TYPES).withMessage('PG type must be BOYS, GIRLS, or CO_LIVING'),

  body('contactNumber')
    .optional()
    .trim()
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Please enter a valid 10-digit Indian mobile number'),

  body('alternateNumber')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Please enter a valid 10-digit Indian mobile number'),

  body('email')
    .optional({ values: 'falsy' })
    .trim()
    .isEmail()
    .withMessage('Please enter a valid email address')
    .normalizeEmail(),

  body('address').optional().isObject().withMessage('Address must be an object'),
  body('address.street').optional().trim().isLength({ max: 200 }),
  body('address.area').optional().trim().isLength({ max: 100 }),
  body('address.city').optional().trim().notEmpty().isLength({ max: 100 }),
  body('address.state').optional().trim().notEmpty().isLength({ max: 100 }),
  body('address.pincode')
    .optional()
    .trim()
    .matches(/^\d{6}$/)
    .withMessage('Pincode must be a 6-digit number'),
  body('address.googleMapLink')
    .optional({ values: 'falsy' })
    .trim()
    .isURL()
    .withMessage('Invalid map link'),

  body('ownerBankDetails').optional().isObject().withMessage('Bank details must be an object'),
  body('ownerBankDetails.accountHolderName').optional().trim().isLength({ max: 100 }),
  body('ownerBankDetails.accountNumber').optional().trim().isLength({ max: 30 }),
  body('ownerBankDetails.ifscCode').optional({ values: 'falsy' }).trim().isLength({ max: 20 }),
  body('ownerBankDetails.upiId').optional({ values: 'falsy' }).trim().isLength({ max: 100 }),

  body('amenities').optional().isArray().withMessage('Amenities must be an array'),
  body('amenities.*')
    .optional()
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Amenity cannot be empty'),

  body('rules').optional().isArray().withMessage('Rules must be an array'),
  body('rules.*').optional().isString().trim().notEmpty().withMessage('Rule cannot be empty'),

  body('totalFloors')
    .optional()
    .isInt({ min: 0, max: 100 })
    .withMessage('Total floors must be between 0 and 100')
    .toInt(),

  body('images').optional().isArray().withMessage('Images must be an array'),
  body('images.*').optional().isString().trim().notEmpty().withMessage('Image URL cannot be empty'),

  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean').toBoolean(),
];

export const pgIdValidator = [param('id').isMongoId().withMessage('Invalid PG ID')];

export const getPgsQueryValidator = [
  query('ownerId').optional().isMongoId().withMessage('Invalid owner ID'),
  query('pgType').optional().isIn(PG_TYPES).withMessage('Invalid PG type'),
  query('city').optional().trim().isString(),
  query('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
  query('search').optional().trim().isString(),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be positive').toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),
];
