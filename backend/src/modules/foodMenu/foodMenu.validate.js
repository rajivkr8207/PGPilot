import { body, param, query } from 'express-validator';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const MEALS = ['breakfast', 'lunch', 'snacks', 'dinner'];

const mealValidators = (root) =>
  MEALS.flatMap((meal) => [
    body(`${root}.${meal}.items`)
      .optional()
      .isArray({ max: 20 })
      .withMessage(`${meal} items must be an array with no more than 20 items`),
    body(`${root}.${meal}.items.*`)
      .optional()
      .isString()
      .withMessage(`${meal} item must be text`)
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage(`${meal} items must be between 1 and 100 characters`),
    body(`${root}.${meal}.startTime`)
      .optional()
      .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
      .withMessage(`${meal} start time must use HH:mm format`),
    body(`${root}.${meal}.endTime`)
      .optional()
      .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
      .withMessage(`${meal} end time must use HH:mm format`),
  ]);

export const createFoodMenuValidator = [
  body('propertyId').isMongoId().withMessage('Invalid property ID'),
  body('day').isIn(DAYS).withMessage('Invalid weekday'),
  body('meals').isObject().withMessage('Meals must be an object'),
  ...mealValidators('meals'),
  body('isActive').optional().isBoolean().withMessage('isActive must be boolean').toBoolean(),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters'),
];

export const updateFoodMenuValidator = [
  param('id').isMongoId().withMessage('Invalid food menu ID'),
  body('day').optional().isIn(DAYS).withMessage('Invalid weekday'),
  body('meals').optional().isObject().withMessage('Meals must be an object'),
  ...mealValidators('meals'),
  body('isActive').optional().isBoolean().withMessage('isActive must be boolean').toBoolean(),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters'),
];

export const foodMenuIdValidator = [param('id').isMongoId().withMessage('Invalid food menu ID')];

export const getFoodMenusQueryValidator = [
  query('propertyId').optional().isMongoId().withMessage('Invalid property ID'),
  query('organizationId').optional().isMongoId().withMessage('Invalid organization ID'),
  query('day').optional().isIn(DAYS).withMessage('Invalid weekday'),
  query('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be positive').toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),
];
