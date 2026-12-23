const { body, query } = require('express-validator');
const { PAYMENT_METHODS, PAYMENT_STATUSES } = require('../constants/enums');
const { mongoIdParam } = require('./common');

const createPaymentRules = [
  body('booking').isMongoId().withMessage('A valid booking id is required'),
  body('paymentMethod').isIn(PAYMENT_METHODS).withMessage(`Payment method must be one of: ${PAYMENT_METHODS.join(', ')}`),
];

const updatePaymentStatusRules = [
  mongoIdParam('id'),
  body('status').isIn(PAYMENT_STATUSES).withMessage(`Status must be one of: ${PAYMENT_STATUSES.join(', ')}`),
];

const listPaymentRules = [
  query('status').optional().isIn(PAYMENT_STATUSES).withMessage('Invalid payment status'),
  query('paymentMethod').optional().isIn(PAYMENT_METHODS).withMessage('Invalid payment method'),
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100'),
];

module.exports = { createPaymentRules, updatePaymentStatusRules, listPaymentRules };
