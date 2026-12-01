import { body, param, query } from 'express-validator';

const DEPOSIT_STATUSES = ['pending', 'held', 'partially_refunded', 'refunded', 'settled'];

export const createDepositValidator = [
  body('propertyId').isMongoId().withMessage('Invalid property ID'),
  body('tenantId').isMongoId().withMessage('Invalid tenant ID'),
  body('totalAmount')
    .isFloat({ min: 1 })
    .withMessage('Deposit amount must be at least 1')
    .toFloat(),
  body('depositDate').optional().isISO8601().withMessage('Deposit date must be valid').toDate(),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters'),
];

export const depositIdValidator = [param('id').isMongoId().withMessage('Invalid deposit ID')];

export const depositPaymentValidator = [
  param('id').isMongoId().withMessage('Invalid deposit ID'),
  body('amount')
    .isFloat({ min: 0.01 })
    .withMessage('Payment amount must be at least 0.01')
    .toFloat(),
  body('paymentMethod')
    .optional()
    .isIn(['cash', 'upi', 'bank_transfer', 'card'])
    .withMessage('Unsupported payment method'),
  body('transactionId').optional({ values: 'falsy' }).trim().isLength({ max: 120 }),
];

export const settleDepositValidator = [
  param('id').isMongoId().withMessage('Invalid deposit ID'),
  body('deductedAmount')
    .isFloat({ min: 0 })
    .withMessage('Deducted amount cannot be negative')
    .toFloat(),
  body('refundedAmount')
    .isFloat({ min: 0 })
    .withMessage('Refunded amount cannot be negative')
    .toFloat(),
  body('deductionReason')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Reason cannot exceed 500 characters'),
];

export const getDepositsQueryValidator = [
  query('propertyId').optional().isMongoId().withMessage('Invalid property ID'),
  query('organizationId').optional().isMongoId().withMessage('Invalid organization ID'),
  query('tenantId').optional().isMongoId().withMessage('Invalid tenant ID'),
  query('status').optional().isIn(DEPOSIT_STATUSES).withMessage('Invalid deposit status'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be positive').toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),
];
