const { body } = require('express-validator');

const registerRules = [
  body('name').trim().notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
  body('email').trim().notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address').normalizeEmail(),
  body('password').isString().withMessage('Password is required')
    .isLength({ min: 6, max: 128 }).withMessage('Password must be at least 6 characters'),
  body('phone').optional().trim().isLength({ max: 20 }).withMessage('Phone cannot exceed 20 characters')
    .matches(/^[0-9+\-\s()]*$/).withMessage('Phone may contain only digits, spaces, +, - and ()'),
  body('address').optional().trim().isLength({ max: 300 }).withMessage('Address cannot exceed 300 characters'),
];

const loginRules = [
  body('email').trim().notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address').normalizeEmail(),
  body('password').isString().notEmpty().withMessage('Password is required'),
];

const changePasswordRules = [
  body('currentPassword').isString().notEmpty().withMessage('Current password is required'),
  body('newPassword').isString().isLength({ min: 6, max: 128 }).withMessage('New password must be at least 6 characters')
    .custom((value, { req }) => value !== req.body.currentPassword)
    .withMessage('New password must be different from the current password'),
];

module.exports = { registerRules, loginRules, changePasswordRules };
