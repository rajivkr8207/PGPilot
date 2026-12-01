import { body, param, query } from 'express-validator';

const BILL_STATUSES = ['pending', 'partially_paid', 'paid', 'overdue', 'cancelled'];

export const createElectricBillValidator = [
  body('meterReadingId').isMongoId().withMessage('Invalid meter reading ID'),
  body('tenantId').optional().isMongoId().withMessage('Invalid tenant ID'),
  body('unitsConsumed')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Units consumed cannot be negative')
    .toFloat(),
  body('billingMonth')
    .isInt({ min: 1, max: 12 })
    .withMessage('Billing month must be between 1 and 12')
    .toInt(),
  body('billingYear')
    .isInt({ min: 2020, max: 2100 })
    .withMessage('Billing year must be from 2020 onward')
    .toInt(),
  body('ratePerUnit').isFloat({ min: 0 }).withMessage('Rate per unit cannot be negative').toFloat(),
  body('dueDate').isISO8601().withMessage('Due date must be a valid date').toDate(),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters'),
];

export const updateElectricBillValidator = [
  param('id').isMongoId().withMessage('Invalid electricity bill ID'),
  body('ratePerUnit')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Rate per unit cannot be negative')
    .toFloat(),
  body('dueDate').optional().isISO8601().withMessage('Due date must be a valid date').toDate(),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters'),
];

export const electricBillIdValidator = [
  param('id').isMongoId().withMessage('Invalid electricity bill ID'),
];

export const getElectricBillsQueryValidator = [
  query('propertyId').optional().isMongoId().withMessage('Invalid property ID'),
  query('organizationId').optional().isMongoId().withMessage('Invalid organization ID'),
  query('roomId').optional().isMongoId().withMessage('Invalid room ID'),
  query('tenantId').optional().isMongoId().withMessage('Invalid tenant ID'),
  query('billingMonth')
    .optional()
    .isInt({ min: 1, max: 12 })
    .withMessage('Invalid billing month')
    .toInt(),
  query('billingYear')
    .optional()
    .isInt({ min: 2020, max: 2100 })
    .withMessage('Invalid billing year')
    .toInt(),
  query('status').optional().isIn(BILL_STATUSES).withMessage('Invalid electricity bill status'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be positive').toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),
];
