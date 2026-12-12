import { body, param, query } from 'express-validator';

const TENANT_STATUSES = ['active', 'notice_period', 'vacated'];

export const createTenantValidator = [
  body('userId').optional().isMongoId().withMessage('Invalid tenant user ID'),
  body('user').optional().isObject().withMessage('Tenant account details must be an object'),
  body('user.name').optional().trim().isLength({ min: 3, max: 50 }),
  body('user.username')
    .optional()
    .trim()
    .isLength({ min: 3, max: 30 })
    .matches(/^[a-zA-Z0-9._-]+$/),
  body('user.email').optional({ values: 'falsy' }).trim().isEmail().normalizeEmail(),
  body('user.phone')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^[6-9]\d{9}$/),
  body('user.password').optional().isString().isLength({ min: 8 }),
  body().custom((value) => {
    if (Boolean(value?.userId) === Boolean(value?.user)) {
      throw new Error('Provide either userId or a new user account');
    }
    if (
      value?.user &&
      (!value.user.name ||
        !value.user.username ||
        !value.user.password ||
        (!value.user.email && !value.user.phone))
    ) {
      throw new Error('New tenant account requires name, username, password, and email or phone');
    }
    return true;
  }),
  body('roomId').isMongoId().withMessage('Invalid room ID'),
  body('bedId').isMongoId().withMessage('Invalid bed ID'),
  body('tenantCode')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 30 })
    .withMessage('Tenant code cannot exceed 30 characters'),
  body('fatherName')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 100 })
    .withMessage('Father name cannot exceed 100 characters'),
  body('emergencyContact').optional().isObject().withMessage('Emergency contact must be an object'),
  body('emergencyContact.name').optional({ values: 'falsy' }).trim().isLength({ max: 100 }),
  body('emergencyContact.phone')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Emergency phone must be a valid Indian mobile number'),
  body('emergencyContact.relation').optional({ values: 'falsy' }).trim().isLength({ max: 50 }),
  body('permanentAddress').optional({ values: 'falsy' }).trim().isLength({ max: 500 }),
  body('occupation').optional({ values: 'falsy' }).trim().isLength({ max: 100 }),
  body('checkInDate').isISO8601().withMessage('Check-in date must be valid').toDate(),
  body('expectedCheckOutDate')
    .optional({ nullable: true, values: 'falsy' })
    .isISO8601()
    .withMessage('Expected check-out date must be valid')
    .toDate(),
  body('monthlyRent')
    .optional({ values: 'falsy' })
    .isFloat({ min: 1 })
    .withMessage('Monthly rent must be at least 1')
    .toFloat(),
  body('notes').optional({ values: 'falsy' }).trim().isLength({ max: 500 }),
];

export const updateTenantValidator = [
  param('id').isMongoId().withMessage('Invalid tenant ID'),
  body('tenantCode').optional().trim().isLength({ max: 30 }),
  body('fatherName').optional().trim().isLength({ max: 100 }),
  body('emergencyContact').optional().isObject().withMessage('Emergency contact must be an object'),
  body('emergencyContact.name').optional().trim().isLength({ max: 100 }),
  body('emergencyContact.phone')
    .optional()
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Emergency phone must be a valid Indian mobile number'),
  body('emergencyContact.relation').optional().trim().isLength({ max: 50 }),
  body('permanentAddress').optional().trim().isLength({ max: 500 }),
  body('occupation').optional().trim().isLength({ max: 100 }),
  body('expectedCheckOutDate')
    .optional({ nullable: true })
    .isISO8601()
    .withMessage('Expected check-out date must be valid')
    .toDate(),
  body('actualCheckOutDate')
    .optional({ nullable: true })
    .isISO8601()
    .withMessage('Actual check-out date must be valid')
    .toDate(),
  body('monthlyRent')
    .optional()
    .isFloat({ min: 1 })
    .withMessage('Monthly rent must be at least 1')
    .toFloat(),
  body('status').optional().isIn(TENANT_STATUSES).withMessage('Invalid tenant status'),
  body('notes').optional().trim().isLength({ max: 500 }),
];

export const transferTenantValidator = [
  param('id').isMongoId().withMessage('Invalid tenant ID'),
  body('bedId').isMongoId().withMessage('Invalid destination bed ID'),
  body('transferDate')
    .optional()
    .isISO8601()
    .withMessage('Transfer date must be valid')
    .toDate(),
  body('monthlyRent')
    .optional()
    .isFloat({ min: 1 })
    .withMessage('Monthly rent must be at least 1')
    .toFloat(),
];

export const tenantIdValidator = [param('id').isMongoId().withMessage('Invalid tenant ID')];

export const getTenantsQueryValidator = [
  query('pgId').optional().isMongoId().withMessage('Invalid PG ID'),
  query('roomId').optional().isMongoId().withMessage('Invalid room ID'),
  query('bedId').optional().isMongoId().withMessage('Invalid bed ID'),
  query('status').optional().isIn(TENANT_STATUSES).withMessage('Invalid tenant status'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be positive').toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),
];
