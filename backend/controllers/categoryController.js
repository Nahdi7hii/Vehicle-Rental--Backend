const Category = require('../models/Category');
const Vehicle = require('../models/Vehicle');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const CASE_INSENSITIVE = { locale: 'en', strength: 2 };

async function assertNameIsFree(name, excludeId) {
  const filter = { name };
  if (excludeId) filter._id = { $ne: excludeId };
  const existing = await Category.findOne(filter).collation(CASE_INSENSITIVE);
  if (existing) throw ApiError.conflict('A category with this name already exists');
}

// @route  POST /api/categories   (admin)
const createCategory = asyncHandler(async (req, res) => {
  const { name, description } = req.body;
  await assertNameIsFree(name);
  const category = await Category.create({ name, description });
  sendSuccess(res, { statusCode: 201, message: 'Category created successfully', data: category });
});

// @route  GET /api/categories   (public) - includes how many vehicles use each category
const getCategories = asyncHandler(async (req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ name: 1 }).collation(CASE_INSENSITIVE),
    Vehicle.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  const data = categories.map((c) => ({ ...c.toJSON(), vehicleCount: countMap.get(String(c._id)) || 0 }));
  sendSuccess(res, { message: 'Categories fetched successfully', data });
});

// @route  GET /api/categories/:id   (public)
const getCategoryById = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw ApiError.notFound('Category not found');
  const vehicleCount = await Vehicle.countDocuments({ category: category._id });
  sendSuccess(res, { message: 'Category fetched successfully', data: { ...category.toJSON(), vehicleCount } });
});

// @route  PUT /api/categories/:id   (admin)
const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw ApiError.notFound('Category not found');

  const { name, description } = req.body;
  if (name !== undefined) {
    await assertNameIsFree(name, category._id);
    category.name = name;
  }
  if (description !== undefined) category.description = description;

  await category.save();
  sendSuccess(res, { message: 'Category updated successfully', data: category });
});

// @route  DELETE /api/categories/:id   (admin) - blocked while vehicles use it
const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw ApiError.notFound('Category not found');

  const vehicleCount = await Vehicle.countDocuments({ category: category._id });
  if (vehicleCount > 0) {
    throw ApiError.conflict(`Cannot delete category: it is assigned to ${vehicleCount} vehicle(s)`);
  }

  await category.deleteOne();
  sendSuccess(res, { message: 'Category deleted successfully', data: { _id: category._id } });
});

module.exports = { createCategory, getCategories, getCategoryById, updateCategory, deleteCategory };
