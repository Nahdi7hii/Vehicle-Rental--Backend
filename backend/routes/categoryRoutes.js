const express = require('express');
const {
  createCategory, getCategories, getCategoryById, updateCategory, deleteCategory,
} = require('../controllers/categoryController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const { createCategoryRules, updateCategoryRules } = require('../validators/categoryValidators');
const { mongoIdParam } = require('../validators/common');

const router = express.Router();

router
  .route('/')
  .get(getCategories)
  .post(protect, authorize('admin'), createCategoryRules, validate, createCategory);

router
  .route('/:id')
  .get(mongoIdParam('id'), validate, getCategoryById)
  .put(protect, authorize('admin'), updateCategoryRules, validate, updateCategory)
  .delete(protect, authorize('admin'), mongoIdParam('id'), validate, deleteCategory);

module.exports = router;
