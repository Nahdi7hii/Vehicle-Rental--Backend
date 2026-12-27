const { body, query } = require('express-validator');
const { FUEL_TYPES, TRANSMISSIONS, VEHICLE_STATUSES } = require('../constants/enums');
const { mongoIdParam } = require('./common');

const maxYear = new Date().getFullYear() + 1;

// "optional" lets the same rules serve both create (all required) and update.
function vehicleBodyRules({ optional }) {
  const field = (name) => (optional ? body(name).optional() : body(name));
  return [
    field('name').isString().withMessage('Vehicle name is required').trim()
      .isLength({ min: 1, max: 100 }).withMessage('Vehicle name must be 1-100 characters'),
    field('brand').isString().withMessage('Brand is required').trim()
      .isLength({ min: 1, max: 50 }).withMessage('Brand must be 1-50 characters'),
    field('model').isString().withMessage('Model is required').trim()
      .isLength({ min: 1, max: 50 }).withMessage('Model must be 1-50 characters'),
    field('registrationNumber').isString().withMessage('Registration number is required').trim()
      .isLength({ min: 2, max: 30 }).withMessage('Registration number must be 2-30 characters'),
    field('category').isMongoId().withMessage('A valid category id is required'),
    field('pricePerDay').isFloat({ min: 1, max: 1000000 }).withMessage('Price per day must be a number of at least 1').toFloat(),
    field('fuelType').isIn(FUEL_TYPES).withMessage(`Fuel type must be one of: ${FUEL_TYPES.join(', ')}`),
    field('transmission').isIn(TRANSMISSIONS).withMessage(`Transmission must be one of: ${TRANSMISSIONS.join(', ')}`),
    field('seatingCapacity').isInt({ min: 1, max: 60 }).withMessage('Seating capacity must be between 1 and 60').toInt(),
    field('year').isInt({ min: 1980, max: maxYear }).withMessage(`Year must be between 1980 and ${maxYear}`).toInt(),
    body('description').optional().isString().trim().isLength({ max: 2000 }).withMessage('Description cannot exceed 2000 characters'),
    body('image').optional({ values: 'falsy' }).isString().trim().custom((value) => (
      /^\/vehicles\/[a-z0-9-]+\.svg$/i.test(value)
      || (() => {
        try {
          const url = new URL(value);
          return ['http:', 'https:'].includes(url.protocol) && Boolean(url.hostname);
        } catch {
          return false;
        }
      })()
    )).withMessage('Image must be an HTTP(S) URL or a local vehicle SVG path'),
    body('location').optional().isString().trim().isLength({ max: 100 }).withMessage('Location cannot exceed 100 characters'),
    body('features').optional().isArray({ max: 8 }).withMessage('Features must be an array of at most 8 items'),
    body('features.*').isString().trim().isLength({ min: 1, max: 50 }).withMessage('Each feature must be 1-50 characters'),
    body('status').optional().isIn(VEHICLE_STATUSES).withMessage(`Status must be one of: ${VEHICLE_STATUSES.join(', ')}`),
  ];
}

const createVehicleRules = vehicleBodyRules({ optional: false });
const updateVehicleRules = [mongoIdParam('id'), ...vehicleBodyRules({ optional: true })];

const listVehicleRules = [
  query('search').optional().isString().isLength({ max: 100 }).withMessage('Search text is too long'),
  query('category').optional().isMongoId().withMessage('Invalid category id'),
  query('fuelType').optional().isIn(FUEL_TYPES).withMessage('Invalid fuel type'),
  query('transmission').optional().isIn(TRANSMISSIONS).withMessage('Invalid transmission'),
  query('status').optional().isIn(VEHICLE_STATUSES).withMessage('Invalid status'),
  query('minPrice').optional().isFloat({ min: 0 }).withMessage('minPrice must be a positive number'),
  query('maxPrice').optional().isFloat({ min: 0 }).withMessage('maxPrice must be a positive number'),
  query('seatingCapacity').optional().isInt({ min: 1 }).withMessage('seatingCapacity must be a positive integer'),
  query('minSeats').optional().isInt({ min: 1 }).withMessage('minSeats must be a positive integer'),
  query('available').optional().isIn(['true', 'false']).withMessage('available must be true or false'),
  query('startDate').optional().isISO8601().withMessage('startDate must be a date (YYYY-MM-DD)'),
  query('endDate').optional().isISO8601().withMessage('endDate must be a date (YYYY-MM-DD)'),
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100'),
  query('sort').optional().isString().isLength({ max: 100 }),
];

module.exports = { createVehicleRules, updateVehicleRules, listVehicleRules };
