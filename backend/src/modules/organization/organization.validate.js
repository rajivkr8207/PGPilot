import { body, param, query } from 'express-validator';

export const createOrganizationValidator = [
    body('name')
        .trim()
        .notEmpty()
        .withMessage('Organization name is required')
        .isLength({ min: 3, max: 100 })
        .withMessage('Name must be 3 to 100 characters'),

    body('ownerId')
        .notEmpty()
        .withMessage('Owner ID is required')
        .isMongoId()
        .withMessage('Invalid owner ID'),

    body('email')
        .optional({ nullable: true, values: 'falsy' })
        .trim()
        .isEmail()
        .withMessage('Invalid email')
        .normalizeEmail(),

    body('phone')
        .trim()
        .notEmpty()
        .withMessage('Phone is required')
        .matches(/^[6-9]\d{9}$/)
        .withMessage('Invalid Indian mobile number'),

    body('address')
        .optional()
        .trim()
        .isLength({ max: 300 })
        .withMessage('Address cannot exceed 300 characters'),

    body('city').optional().trim().isString().withMessage('City must be a string'),

    body('state').optional().trim().isString().withMessage('State must be a string'),

    body('pincode')
        .optional({ values: 'falsy' })
        .trim()
        .matches(/^\d{6}$/)
        .withMessage('Invalid 6-digit pincode'),

    body('logo')
        .optional({ nullable: true, values: 'falsy' })
        .isString()
        .withMessage('Logo must be a string'),
];

export const updateOrganizationValidator = [
    body('name')
        .optional()
        .trim()
        .isLength({ min: 3, max: 100 })
        .withMessage('Name must be 3 to 100 characters'),

    body('email')
        .optional({ nullable: true, values: 'falsy' })
        .trim()
        .isEmail()
        .withMessage('Invalid email')
        .normalizeEmail(),

    body('phone')
        .optional()
        .trim()
        .matches(/^[6-9]\d{9}$/)
        .withMessage('Invalid Indian mobile number'),

    body('address')
        .optional()
        .trim()
        .isLength({ max: 300 })
        .withMessage('Address cannot exceed 300 characters'),

    body('city').optional().trim().isString().withMessage('City must be a string'),

    body('state').optional().trim().isString().withMessage('State must be a string'),

    body('pincode')
        .optional({ values: 'falsy' })
        .trim()
        .matches(/^\d{6}$/)
        .withMessage('Invalid 6-digit pincode'),

    body('logo')
        .optional({ nullable: true, values: 'falsy' })
        .isString()
        .withMessage('Logo must be a string'),
];

export const organizationIdValidator = [
    param('id').isMongoId().withMessage('Invalid organization ID'),
];

export const updateOrganizationStatusValidator = [
    param('id').isMongoId().withMessage('Invalid organization ID'),

    body('status')
        .notEmpty()
        .withMessage('Status is required')
        .isIn(['active', 'inactive', 'suspended'])
        .withMessage('Invalid organization status'),
];

export const getAllOrganizationsValidator = [
    query('page')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer')
        .toInt(),

    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100')
        .toInt(),
];
