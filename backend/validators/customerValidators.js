const { body } = require('express-validator');
const { mongoIdParam } = require('./common');

const updateCustomerRules = [
  mongoIdParam('id'),
  body('name').optional().isString().trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
  body('email').optional().trim().isEmail().withMessage('Please provide a valid email address').normalizeEmail(),
  body('phone').optional().isString().trim().isLength({ max: 20 }).withMessage('Phone cannot exceed 20 characters')
    .matches(/^[0-9+\-\s()]*$/).withMessage('Phone may contain only digits, spaces, +, - and ()'),
  body('address').optional().isString().trim().isLength({ max: 300 }).withMessage('Address cannot exceed 300 characters'),
];

module.exports = { updateCustomerRules };
