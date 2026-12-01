import { body, param, query } from 'express-validator';

const RENT_STATUSES = ['pending', 'partially_paid', 'paid', 'overdue', 'cancelled'];

export const createRentValidator = [
  body('propertyId')
    .notEmpty()
    .withMessage('Property ID is required')
    .isMongoId()
    .withMessage('Invalid property ID'),

  body('roomId')
    .notEmpty()
    .withMessage('Room ID is required')
    .isMongoId()
    .withMessage('Invalid room ID'),

  body('tenantId')
    .notEmpty()
    .withMessage('Tenant ID is required')
    .isMongoId()
    .withMessage('Invalid tenant ID'),

  body('billingMonth')
    .notEmpty()
    .withMessage('Billing month is required')
    .isInt({ min: 1, max: 12 })
    .withMessage('Billing month must be between 1 and 12')
    .toInt(),

  body('billingYear')
    .notEmpty()
    .withMessage('Billing year is required')
    .isInt({ min: 2020, max: 2100 })
    .withMessage('Billing year must be 2020 or later')
    .toInt(),

  body('rentAmount')
    .notEmpty()
    .withMessage('Rent amount is required')
    .isFloat({ min: 1 })
    .withMessage('Rent amount must be at least 1')
    .toFloat(),

  body('paidAmount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Paid amount cannot be negative')
    .toFloat()
    .custom((value, { req }) => {
      const rentAmount = Number(req.body?.rentAmount);
      if (Number.isFinite(rentAmount) && value > rentAmount) {
        throw new Error('Paid amount cannot exceed rent amount');
      }
      return true;
    }),

  body('dueDate')
    .notEmpty()
    .withMessage('Due date is required')
    .isISO8601()
    .withMessage('Due date must be a valid ISO8601 date')
    .toDate(),

  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters'),
];

export const updateRentValidator = [
  param('id').isMongoId().withMessage('Invalid rent ID'),

  body('rentAmount')
    .optional()
    .isFloat({ min: 1 })
    .withMessage('Rent amount must be at least 1')
    .toFloat(),

  body('dueDate')
    .optional()
    .isISO8601()
    .withMessage('Due date must be a valid ISO8601 date')
    .toDate(),

  body('status').optional().isIn(RENT_STATUSES).withMessage('Invalid rent status'),

  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters'),
];

export const recordRentPaymentValidator = [
  param('id').isMongoId().withMessage('Invalid rent ID'),

  body('amount')
    .notEmpty()
    .withMessage('Payment amount is required')
    .isFloat({ gt: 0 })
    .withMessage('Payment amount must be greater than 0')
    .toFloat(),

  body('paidAt')
    .optional()
    .isISO8601()
    .withMessage('Paid date must be a valid ISO8601 date')
    .toDate(),

  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters'),
];

export const updateRentStatusValidator = [
  param('id').isMongoId().withMessage('Invalid rent ID'),

  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(RENT_STATUSES)
    .withMessage('Invalid rent status'),
];

export const rentIdValidator = [param('id').isMongoId().withMessage('Invalid rent ID')];

export const getRentsQueryValidator = [
  query('propertyId').optional().isMongoId().withMessage('Invalid property ID'),

  query('organizationId').optional().isMongoId().withMessage('Invalid organization ID'),

  query('roomId').optional().isMongoId().withMessage('Invalid room ID'),

  query('tenantId').optional().isMongoId().withMessage('Invalid tenant ID'),

  query('billingMonth')
    .optional()
    .isInt({ min: 1, max: 12 })
    .withMessage('Billing month must be between 1 and 12')
    .toInt(),

  query('billingYear')
    .optional()
    .isInt({ min: 2020, max: 2100 })
    .withMessage('Billing year must be 2020 or later')
    .toInt(),

  query('status').optional().isIn(RENT_STATUSES).withMessage('Invalid rent status'),

  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer').toInt(),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),
];
