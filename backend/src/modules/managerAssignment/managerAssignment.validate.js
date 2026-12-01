import { body, param, query } from 'express-validator';

const STATUSES = ['active', 'inactive'];

export const createManagerAssignmentValidator = [
  body('propertyId').isMongoId().withMessage('Invalid property ID'),
  body('managerId').isMongoId().withMessage('Invalid manager ID'),
  body('startDate').isISO8601().withMessage('Start date must be valid').toDate(),
  body('endDate')
    .optional({ nullable: true })
    .isISO8601()
    .withMessage('End date must be valid')
    .toDate(),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters'),
];

export const updateManagerAssignmentValidator = [
  param('id').isMongoId().withMessage('Invalid manager assignment ID'),
  body('status').optional().isIn(STATUSES).withMessage('Invalid assignment status'),
  body('startDate').optional().isISO8601().withMessage('Start date must be valid').toDate(),
  body('endDate')
    .optional({ nullable: true })
    .isISO8601()
    .withMessage('End date must be valid')
    .toDate(),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters'),
];

export const managerAssignmentIdValidator = [
  param('id').isMongoId().withMessage('Invalid manager assignment ID'),
];

export const getManagerAssignmentsQueryValidator = [
  query('propertyId').optional().isMongoId().withMessage('Invalid property ID'),
  query('organizationId').optional().isMongoId().withMessage('Invalid organization ID'),
  query('managerId').optional().isMongoId().withMessage('Invalid manager ID'),
  query('status').optional().isIn(STATUSES).withMessage('Invalid assignment status'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be positive').toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),
];
