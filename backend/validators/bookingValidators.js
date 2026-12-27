const { body, query } = require('express-validator');
const { BOOKING_STATUSES } = require('../constants/enums');
const { mongoIdParam } = require('./common');

const createBookingRules = [
  body('vehicle').isMongoId().withMessage('A valid vehicle id is required'),
  body('startDate').notEmpty().withMessage('Start date is required')
    .isISO8601({ strict: true }).withMessage('Start date must be a valid date (YYYY-MM-DD)'),
  body('endDate').notEmpty().withMessage('End date is required')
    .isISO8601({ strict: true }).withMessage('End date must be a valid date (YYYY-MM-DD)'),
  body('pickupLocation').isString().withMessage('Pickup location is required').trim()
    .isLength({ min: 2, max: 200 }).withMessage('Pickup location must be 2-200 characters'),
  body('returnLocation').isString().withMessage('Return location is required').trim()
    .isLength({ min: 2, max: 200 }).withMessage('Return location must be 2-200 characters'),
  body('note').optional().isString().trim().isLength({ max: 500 }).withMessage('Note cannot exceed 500 characters'),
];

const availabilityRules = [
  query('vehicleId').isMongoId().withMessage('A valid vehicleId is required'),
  query('startDate').isISO8601({ strict: true }).withMessage('startDate must be a valid date (YYYY-MM-DD)'),
  query('endDate').isISO8601({ strict: true }).withMessage('endDate must be a valid date (YYYY-MM-DD)'),
];

const vehicleAvailabilityRules = [
  mongoIdParam('id'),
  query('startDate').isISO8601({ strict: true }).withMessage('startDate must be a valid date (YYYY-MM-DD)'),
  query('endDate').isISO8601({ strict: true }).withMessage('endDate must be a valid date (YYYY-MM-DD)'),
];

const listBookingRules = [
  query('status').optional().isIn(BOOKING_STATUSES).withMessage('Invalid booking status'),
  query('vehicle').optional().isMongoId().withMessage('Invalid vehicle id'),
  query('user').optional().isMongoId().withMessage('Invalid user id'),
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100'),
];

const cancelBookingRules = [
  mongoIdParam('id'),
  body('reason').optional().isString().trim().isLength({ max: 300 }).withMessage('Reason cannot exceed 300 characters'),
];

const updateBookingStatusRules = [
  mongoIdParam('id'),
  body('status').isIn(BOOKING_STATUSES).withMessage(`Status must be one of: ${BOOKING_STATUSES.join(', ')}`),
  body('reason').optional().isString().trim().isLength({ max: 300 }).withMessage('Reason cannot exceed 300 characters'),
];

module.exports = {
  createBookingRules,
  availabilityRules,
  vehicleAvailabilityRules,
  listBookingRules,
  cancelBookingRules,
  updateBookingStatusRules,
};
