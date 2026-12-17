import { param, query } from 'express-validator';

export const notificationIdValidator = [
  param('id').isMongoId().withMessage('Invalid notification ID'),
];

export const getNotificationsQueryValidator = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer').toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),
];
