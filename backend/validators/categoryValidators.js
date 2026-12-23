const { body } = require('express-validator');
const { mongoIdParam } = require('./common');

const createCategoryRules = [
  body('name').isString().withMessage('Category name is required').trim()
    .isLength({ min: 2, max: 50 }).withMessage('Category name must be 2-50 characters'),
  body('description').optional().isString().trim().isLength({ max: 500 }).withMessage('Description cannot exceed 500 characters'),
];

const updateCategoryRules = [
  mongoIdParam('id'),
  body('name').optional().isString().trim()
    .isLength({ min: 2, max: 50 }).withMessage('Category name must be 2-50 characters'),
  body('description').optional().isString().trim().isLength({ max: 500 }).withMessage('Description cannot exceed 500 characters'),
];

module.exports = { createCategoryRules, updateCategoryRules };
