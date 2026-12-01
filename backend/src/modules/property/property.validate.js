import { body, param, query } from 'express-validator';

const GENDER_TYPES = ['boys', 'girls', 'co_living'];
const PROPERTY_STATUSES = ['active', 'inactive'];

export const createPropertyValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Property name is required')
    .isLength({ min: 3, max: 100 })
    .withMessage('Name must be 3 to 100 characters'),

  body('address')
    .trim()
    .notEmpty()
    .withMessage('Address is required')
    .isLength({ min: 5, max: 300 })
    .withMessage('Address must be 5 to 300 characters'),

  body('city')
    .trim()
    .notEmpty()
    .withMessage('City is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('City must be 2 to 100 characters'),

  body('state')
    .trim()
    .notEmpty()
    .withMessage('State is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('State must be 2 to 100 characters'),

  body('pincode')
    .trim()
    .notEmpty()
    .withMessage('Pincode is required')
    .matches(/^\d{6}$/)
    .withMessage('Invalid 6-digit pincode'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),

  body('genderType')
    .optional()
    .isIn(GENDER_TYPES)
    .withMessage('Gender type must be boys, girls, or co_living'),

  body('totalFloors')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Total floors must be an integer between 1 and 100')
    .toInt(),

  body('contactNumber')
    .trim()
    .notEmpty()
    .withMessage('Contact number is required')
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Invalid Indian mobile number'),
];

export const updatePropertyValidator = [
  param('id').isMongoId().withMessage('Invalid property ID'),

  body('name')
    .optional()
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage('Name must be 3 to 100 characters'),

  body('address')
    .optional()
    .trim()
    .isLength({ min: 5, max: 300 })
    .withMessage('Address must be 5 to 300 characters'),

  body('city')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('City must be 2 to 100 characters'),

  body('state')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('State must be 2 to 100 characters'),

  body('pincode')
    .optional()
    .trim()
    .matches(/^\d{6}$/)
    .withMessage('Invalid 6-digit pincode'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),

  body('genderType')
    .optional()
    .isIn(GENDER_TYPES)
    .withMessage('Gender type must be boys, girls, or co_living'),

  body('totalFloors')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Total floors must be an integer between 1 and 100')
    .toInt(),

  body('contactNumber')
    .optional()
    .trim()
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Invalid Indian mobile number'),
];

export const propertyIdValidator = [param('id').isMongoId().withMessage('Invalid property ID')];

export const updatePropertyStatusValidator = [
  param('id').isMongoId().withMessage('Invalid property ID'),

  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(PROPERTY_STATUSES)
    .withMessage('Status must be active or inactive'),
];

export const getPropertiesQueryValidator = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer').toInt(),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),

  query('status')
    .optional()
    .isIn(PROPERTY_STATUSES)
    .withMessage('Status must be active or inactive'),

  query('genderType')
    .optional()
    .isIn(GENDER_TYPES)
    .withMessage('Gender type must be boys, girls, or co_living'),

  query('city').optional().trim().isString().withMessage('City must be a string'),

  query('search').optional().trim().isString().withMessage('Search must be a string'),

  query('organizationId').optional().isMongoId().withMessage('Invalid organization ID'),

  query('ownerId').optional().isMongoId().withMessage('Invalid owner ID'),
];
