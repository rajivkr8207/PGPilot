import { body, param, query } from 'express-validator';

const BED_TYPES = ['single', 'double', 'bunk'];
const BED_STATUSES = ['available', 'occupied', 'maintenance', 'inactive'];

export const createBedValidator = [
  body('roomId').isMongoId().withMessage('Invalid room ID'),
  body('bedNumber')
    .trim()
    .notEmpty()
    .isLength({ max: 30 })
    .withMessage('Bed number is required and cannot exceed 30 characters'),
  body('bedType').optional().isIn(BED_TYPES).withMessage('Invalid bed type'),
  body('capacity')
    .optional()
    .isInt({ min: 1, max: 3 })
    .withMessage('Bed capacity must be between 1 and 3 people')
    .toInt(),
  body('occupiedCount')
    .optional()
    .isInt({ min: 0, max: 3 })
    .withMessage('Occupied count must be between 0 and 3')
    .toInt(),
  body('monthlyRent').isFloat({ min: 1 }).withMessage('Monthly rent must be at least 1').toFloat(),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
];

export const updateBedValidator = [
  param('id').isMongoId().withMessage('Invalid bed ID'),
  body('bedNumber')
    .optional()
    .trim()
    .notEmpty()
    .isLength({ max: 30 })
    .withMessage('Invalid bed number'),
  body('bedType').optional().isIn(BED_TYPES).withMessage('Invalid bed type'),
  body('capacity')
    .optional()
    .isInt({ min: 1, max: 3 })
    .withMessage('Bed capacity must be between 1 and 3 people')
    .toInt(),
  body('occupiedCount')
    .optional()
    .isInt({ min: 0, max: 3 })
    .withMessage('Occupied count must be between 0 and 3')
    .toInt(),
  body('monthlyRent')
    .optional()
    .isFloat({ min: 1 })
    .withMessage('Monthly rent must be at least 1')
    .toFloat(),
  body('status').optional().isIn(BED_STATUSES).withMessage('Invalid bed status'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
];

export const bedIdValidator = [param('id').isMongoId().withMessage('Invalid bed ID')];

export const getBedsQueryValidator = [
  query('pgId').optional().isMongoId().withMessage('Invalid PG ID'),
  query('roomId').optional().isMongoId().withMessage('Invalid room ID'),
  query('status')
    .optional()
    .isIn(BED_STATUSES)
    .withMessage('Invalid bed status'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be positive').toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),
];
