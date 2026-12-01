import { body, param, query } from 'express-validator';

const COMPLAINT_STATUSES = ['open', 'in_progress', 'resolved', 'rejected'];
const COMPLAINT_CATEGORIES = [
  'electricity',
  'water',
  'cleaning',
  'food',
  'maintenance',
  'internet',
  'other',
];
const COMPLAINT_PRIORITIES = ['low', 'medium', 'high', 'urgent'];

export const createComplaintValidator = [
  body('propertyId').isMongoId().withMessage('Invalid property ID'),
  body('roomId').isMongoId().withMessage('Invalid room ID'),
  body('title')
    .trim()
    .isLength({ min: 3, max: 150 })
    .withMessage('Title must be between 3 and 150 characters'),
  body('description')
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage('Description cannot exceed 2000 characters'),
  body('category').isIn(COMPLAINT_CATEGORIES).withMessage('Invalid complaint category'),
  body('priority').optional().isIn(COMPLAINT_PRIORITIES).withMessage('Invalid complaint priority'),
];

export const updateComplaintValidator = [
  param('id').isMongoId().withMessage('Invalid complaint ID'),
  body('status').optional().isIn(COMPLAINT_STATUSES).withMessage('Invalid complaint status'),
  body('assignedTo').optional({ nullable: true }).isMongoId().withMessage('Invalid assignee ID'),
  body('resolutionNote')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Resolution note cannot exceed 1000 characters'),
];

export const complaintIdValidator = [param('id').isMongoId().withMessage('Invalid complaint ID')];

export const getComplaintsQueryValidator = [
  query('propertyId').optional().isMongoId().withMessage('Invalid property ID'),
  query('organizationId').optional().isMongoId().withMessage('Invalid organization ID'),
  query('tenantId').optional().isMongoId().withMessage('Invalid tenant ID'),
  query('status').optional().isIn(COMPLAINT_STATUSES).withMessage('Invalid complaint status'),
  query('category').optional().isIn(COMPLAINT_CATEGORIES).withMessage('Invalid complaint category'),
  query('priority').optional().isIn(COMPLAINT_PRIORITIES).withMessage('Invalid complaint priority'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be positive').toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),
];
