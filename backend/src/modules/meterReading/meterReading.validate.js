import { body, param, query } from 'express-validator';

export const createMeterReadingValidator = [
  body('propertyId').isMongoId().withMessage('Invalid property ID'),
  body('roomId').isMongoId().withMessage('Invalid room ID'),
  body('currentReading')
    .isFloat({ min: 0 })
    .withMessage('Current reading cannot be negative')
    .toFloat(),
  body('readingDate').optional().isISO8601().withMessage('Reading date must be valid').toDate(),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters'),
];

export const updateMeterReadingValidator = [
  param('id').isMongoId().withMessage('Invalid meter reading ID'),
  body('currentReading')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Current reading cannot be negative')
    .toFloat(),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters'),
];

export const meterReadingIdValidator = [
  param('id').isMongoId().withMessage('Invalid meter reading ID'),
];

export const getMeterReadingsQueryValidator = [
  query('propertyId').optional().isMongoId().withMessage('Invalid property ID'),
  query('organizationId').optional().isMongoId().withMessage('Invalid organization ID'),
  query('roomId').optional().isMongoId().withMessage('Invalid room ID'),
  query('tenantId').optional().isMongoId().withMessage('Invalid tenant ID'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be positive').toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),
];
