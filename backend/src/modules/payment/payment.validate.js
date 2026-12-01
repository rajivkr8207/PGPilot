import { body, param, query } from 'express-validator';

const PAYMENT_TYPES = ['rent', 'electricity', 'other'];
const PAYMENT_METHODS = ['cash', 'upi', 'bank_transfer', 'card', 'online'];
const PAYMENT_STATUSES = ['pending', 'success', 'failed', 'refunded'];

export const createPaymentValidator = [
  body('propertyId')
    .notEmpty()
    .withMessage('Property ID is required')
    .isMongoId()
    .withMessage('Invalid property ID'),

  body('tenantId')
    .notEmpty()
    .withMessage('Tenant ID is required')
    .isMongoId()
    .withMessage('Invalid tenant ID'),

  body('rentId')
    .optional({ nullable: true, values: 'falsy' })
    .isMongoId()
    .withMessage('Invalid rent ID'),

  body('electricBillId')
    .optional({ nullable: true, values: 'falsy' })
    .isMongoId()
    .withMessage('Invalid electricity bill ID'),

  body('amount')
    .notEmpty()
    .withMessage('Amount is required')
    .isFloat({ min: 1 })
    .withMessage('Amount must be at least 1')
    .toFloat(),

  body('paymentType')
    .notEmpty()
    .withMessage('Payment type is required')
    .isIn(PAYMENT_TYPES)
    .withMessage('Payment type must be rent, electricity, or other'),

  body('paymentMethod')
    .notEmpty()
    .withMessage('Payment method is required')
    .isIn(PAYMENT_METHODS)
    .withMessage('Payment method must be cash, upi, bank_transfer, card, or online'),

  body('transactionId')
    .optional({ nullable: true, values: 'falsy' })
    .trim()
    .isString()
    .withMessage('Transaction ID must be a string')
    .isLength({ max: 120 })
    .withMessage('Transaction ID cannot exceed 120 characters'),

  body('paymentDate')
    .optional()
    .isISO8601()
    .withMessage('Payment date must be a valid ISO8601 date')
    .toDate(),

  body('status')
    .optional()
    .isIn(PAYMENT_STATUSES)
    .withMessage('Status must be pending, success, failed, or refunded'),

  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters'),
];

export const createRazorpayOrderValidator = [
  body('propertyId')
    .notEmpty()
    .withMessage('Property ID is required')
    .isMongoId()
    .withMessage('Invalid property ID'),

  body('tenantId')
    .optional({ nullable: true, values: 'falsy' })
    .isMongoId()
    .withMessage('Invalid tenant ID'),

  body('rentId')
    .optional({ nullable: true, values: 'falsy' })
    .isMongoId()
    .withMessage('Invalid rent ID'),

  body('electricBillId')
    .optional({ nullable: true, values: 'falsy' })
    .isMongoId()
    .withMessage('Invalid electricity bill ID'),

  body('amount')
    .notEmpty()
    .withMessage('Amount is required')
    .isFloat({ min: 1 })
    .withMessage('Amount must be at least 1')
    .toFloat(),

  body('paymentType')
    .notEmpty()
    .withMessage('Payment type is required')
    .isIn(PAYMENT_TYPES)
    .withMessage('Payment type must be rent, electricity, or other'),

  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters'),
];

export const verifyRazorpayPaymentValidator = [
  body('razorpay_order_id')
    .trim()
    .notEmpty()
    .withMessage('razorpay_order_id is required')
    .isString()
    .withMessage('razorpay_order_id must be a string'),

  body('razorpay_payment_id')
    .trim()
    .notEmpty()
    .withMessage('razorpay_payment_id is required')
    .isString()
    .withMessage('razorpay_payment_id must be a string'),

  body('razorpay_signature')
    .trim()
    .notEmpty()
    .withMessage('razorpay_signature is required')
    .isString()
    .withMessage('razorpay_signature must be a string'),
];

export const updatePaymentStatusValidator = [
  param('id').isMongoId().withMessage('Invalid payment ID'),

  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(PAYMENT_STATUSES)
    .withMessage('Status must be pending, success, failed, or refunded'),

  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters'),
];

export const paymentIdValidator = [param('id').isMongoId().withMessage('Invalid payment ID')];

export const getPaymentsQueryValidator = [
  query('propertyId').optional().isMongoId().withMessage('Invalid property ID'),

  query('organizationId').optional().isMongoId().withMessage('Invalid organization ID'),

  query('tenantId').optional().isMongoId().withMessage('Invalid tenant ID'),

  query('rentId').optional().isMongoId().withMessage('Invalid rent ID'),

  query('electricBillId').optional().isMongoId().withMessage('Invalid electricity bill ID'),

  query('paymentType')
    .optional()
    .isIn(PAYMENT_TYPES)
    .withMessage('Payment type must be rent, electricity, or other'),

  query('paymentMethod').optional().isIn(PAYMENT_METHODS).withMessage('Invalid payment method'),

  query('status')
    .optional()
    .isIn(PAYMENT_STATUSES)
    .withMessage('Status must be pending, success, failed, or refunded'),

  query('startDate')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid ISO8601 date')
    .toDate(),

  query('endDate')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid ISO8601 date')
    .toDate(),

  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer').toInt(),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),
];
