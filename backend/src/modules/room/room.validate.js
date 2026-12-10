import { body, param, query } from 'express-validator';

const ROOM_STATUSES = ['active', 'inactive', 'maintenance'];

export const createRoomValidator = [
  body('pgId')
    .notEmpty()
    .withMessage('PG ID is required')
    .isMongoId()
    .withMessage('Invalid PG ID'),

  body('roomNumber')
    .trim()
    .notEmpty()
    .withMessage('Room number is required')
    .isLength({ min: 1, max: 30 })
    .withMessage('Room number must be 1 to 30 characters'),

  body('floorNumber')
    .optional()
    .isInt({ min: 0, max: 100 })
    .withMessage('Floor number must be an integer between 0 and 100')
    .toInt(),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),

  body('status')
    .optional()
    .isIn(ROOM_STATUSES)
    .withMessage('Status must be active, inactive, or maintenance'),

  body('amenities').optional().isArray().withMessage('Amenities must be an array'),

  body('amenities.*')
    .optional()
    .isString()
    .withMessage('Each amenity must be a string')
    .trim()
    .notEmpty()
    .withMessage('Amenity cannot be empty'),
];

export const updateRoomValidator = [
  param('id').isMongoId().withMessage('Invalid room ID'),

  body('roomNumber')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Room number cannot be empty')
    .isLength({ min: 1, max: 30 })
    .withMessage('Room number must be 1 to 30 characters'),

  body('floorNumber')
    .optional()
    .isInt({ min: 0, max: 100 })
    .withMessage('Floor number must be an integer between 0 and 100')
    .toInt(),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),

  body('status')
    .optional()
    .isIn(ROOM_STATUSES)
    .withMessage('Status must be active, inactive, or maintenance'),

  body('amenities').optional().isArray().withMessage('Amenities must be an array'),

  body('amenities.*')
    .optional()
    .isString()
    .withMessage('Each amenity must be a string')
    .trim()
    .notEmpty()
    .withMessage('Amenity cannot be empty'),
];

export const roomIdValidator = [param('id').isMongoId().withMessage('Invalid room ID')];

export const updateRoomStatusValidator = [
  param('id').isMongoId().withMessage('Invalid room ID'),

  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(ROOM_STATUSES)
    .withMessage('Status must be active, inactive, or maintenance'),
];

export const getRoomsQueryValidator = [
  query('pgId').optional().isMongoId().withMessage('Invalid PG ID'),

  query('status')
    .optional()
    .isIn(ROOM_STATUSES)
    .withMessage('Status must be active, inactive, or maintenance'),

  query('onlyAvailable')
    .optional()
    .isBoolean()
    .withMessage('onlyAvailable must be a boolean')
    .toBoolean(),

  query('floorNumber')
    .optional()
    .isInt({ min: 0, max: 100 })
    .withMessage('Floor number must be an integer between 0 and 100')
    .toInt(),

  query('search').optional().trim().isString().withMessage('Search must be a string'),

  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer').toInt(),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),
];
