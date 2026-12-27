const Vehicle = require('../models/Vehicle');
const Category = require('../models/Category');
const Booking = require('../models/Booking');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { escapeRegex, getPagination, buildPagination, getSort } = require('../utils/queryHelpers');
const { toUtcDateOnly, todayUtc } = require('../utils/dates');
const { BLOCKING_BOOKING_STATUSES } = require('../constants/enums');

const EDITABLE_FIELDS = [
  'name', 'brand', 'model', 'registrationNumber', 'category', 'description', 'image', 'location', 'features',
  'pricePerDay', 'fuelType', 'transmission', 'seatingCapacity', 'year', 'status',
];
const SORTABLE_FIELDS = ['pricePerDay', 'name', 'brand', 'year', 'seatingCapacity', 'createdAt'];
const SORT_ALIASES = {
  price_asc: 'pricePerDay',
  price_desc: '-pricePerDay',
  newest: '-createdAt',
};

const getFleetStats = asyncHandler(async (req, res) => {
  const [totalVehicles, availableVehicles, categories, lowestPrice] = await Promise.all([
    Vehicle.countDocuments(),
    Vehicle.countDocuments({ status: 'available' }),
    Vehicle.distinct('category'),
    Vehicle.aggregate([{ $group: { _id: null, price: { $min: '$pricePerDay' } } }]),
  ]);
  sendSuccess(res, {
    message: 'Fleet statistics fetched successfully',
    data: {
      totalVehicles,
      availableVehicles,
      categoryCount: categories.filter(Boolean).length,
      startingPricePerDay: lowestPrice[0]?.price ?? null,
    },
  });
});

function pick(source, fields) {
  return fields.reduce((acc, field) => {
    if (source[field] !== undefined) acc[field] = source[field];
    return acc;
  }, {});
}

async function assertCategoryExists(categoryId) {
  if (!(await Category.exists({ _id: categoryId }))) throw ApiError.badRequest('Category does not exist');
}

// @route  POST /api/vehicles   (admin)
const createVehicle = asyncHandler(async (req, res) => {
  const data = pick(req.body, EDITABLE_FIELDS);
  await assertCategoryExists(data.category);

  const vehicle = await Vehicle.create(data);
  await vehicle.populate('category', 'name');
  sendSuccess(res, { statusCode: 201, message: 'Vehicle created successfully', data: vehicle });
});

/**
 * @route  GET /api/vehicles   (public)
 * Query: search, category, fuelType, transmission, status, minPrice, maxPrice,
 *        seatingCapacity (exact), minSeats, available=true, startDate, endDate,
 *        page, limit, sort (e.g. "pricePerDay" or "-pricePerDay,name")
 *
 * available=true          -> vehicles whose status is "available"
 * startDate + endDate     -> additionally hides vehicles with a conflicting booking
 *                            and vehicles under maintenance
 */
const getVehicles = asyncHandler(async (req, res) => {
  const {
    search, category, fuelType, transmission, status,
    minPrice, maxPrice, seatingCapacity, minSeats, available, startDate, endDate,
  } = req.query;

  const filter = {};

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: regex }, { brand: regex }, { model: regex }];
  }
  if (category) filter.category = category;
  if (fuelType) filter.fuelType = fuelType;
  if (transmission) filter.transmission = transmission;
  if (status) filter.status = status;
  if (seatingCapacity) filter.seatingCapacity = Number(seatingCapacity);
  else if (minSeats) filter.seatingCapacity = { $gte: Number(minSeats) };

  if (minPrice || maxPrice) {
    filter.pricePerDay = {};
    if (minPrice) filter.pricePerDay.$gte = Number(minPrice);
    if (maxPrice) filter.pricePerDay.$lte = Number(maxPrice);
    if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) {
      throw ApiError.badRequest('minPrice cannot be greater than maxPrice');
    }
  }

  if (available === 'true') filter.status = 'available';

  if (startDate || endDate) {
    const start = toUtcDateOnly(startDate);
    const end = toUtcDateOnly(endDate);
    if (!start || !end) throw ApiError.badRequest('Provide both startDate and endDate to filter by dates');
    if (start >= end) throw ApiError.badRequest('startDate must be before endDate');

    const busyVehicleIds = await Booking.distinct('vehicle', {
      status: { $in: BLOCKING_BOOKING_STATUSES },
      startDate: { $lt: end },
      endDate: { $gt: start },
    });
    filter._id = { $nin: busyVehicleIds };
    // A rented vehicle can still be free for future dates; maintenance never is.
    if (!filter.status) filter.status = { $ne: 'maintenance' };
  }

  const { page, limit, skip } = getPagination(req.query, 12, 100);
  const sort = getSort(SORT_ALIASES[req.query.sort] || req.query.sort, SORTABLE_FIELDS, { createdAt: -1 });

  const [vehicles, total] = await Promise.all([
    Vehicle.find(filter).populate('category', 'name').sort(sort).skip(skip).limit(limit),
    Vehicle.countDocuments(filter),
  ]);

  sendSuccess(res, {
    message: 'Vehicles fetched successfully',
    data: vehicles,
    pagination: buildPagination(page, limit, total),
  });
});

// @route  GET /api/vehicles/:id   (public) - includes upcoming booked date ranges
const getVehicleById = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findById(req.params.id).populate('category', 'name description');
  if (!vehicle) throw ApiError.notFound('Vehicle not found');

  // Only dates are exposed, never who booked them.
  const bookedRanges = await Booking.find({
    vehicle: vehicle._id,
    status: { $in: BLOCKING_BOOKING_STATUSES },
    endDate: { $gt: todayUtc() },
  })
    .select('startDate endDate -_id')
    .sort({ startDate: 1 })
    .lean();

  sendSuccess(res, {
    message: 'Vehicle fetched successfully',
    data: { ...vehicle.toJSON(), bookedRanges },
  });
});

// @route  PUT /api/vehicles/:id   (admin)
const updateVehicle = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findById(req.params.id);
  if (!vehicle) throw ApiError.notFound('Vehicle not found');

  const updates = pick(req.body, EDITABLE_FIELDS);
  if (updates.category) await assertCategoryExists(updates.category);

  // "rented" is driven by bookings; the admin may only toggle available/maintenance.
  if (updates.status === 'rented' && vehicle.status !== 'rented') {
    throw ApiError.badRequest('Status "rented" is set automatically when a booking becomes active');
  }
  if (updates.status === 'available') {
    const hasActive = await Booking.exists({ vehicle: vehicle._id, status: 'active' });
    if (hasActive) throw ApiError.conflict('Vehicle has an active rental; complete it before marking it available');
  }

  Object.assign(vehicle, updates);
  await vehicle.save();
  await vehicle.populate('category', 'name');

  sendSuccess(res, { message: 'Vehicle updated successfully', data: vehicle });
});

// @route  DELETE /api/vehicles/:id   (admin)
// Blocked while the vehicle has an active rental or any upcoming pending/confirmed booking.
const deleteVehicle = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findById(req.params.id);
  if (!vehicle) throw ApiError.notFound('Vehicle not found');

  const blocking = await Booking.countDocuments({
    vehicle: vehicle._id,
    $or: [
      { status: 'active' },
      { status: { $in: ['pending', 'confirmed'] }, endDate: { $gt: todayUtc() } },
    ],
  });
  if (blocking > 0) {
    throw ApiError.conflict(`Cannot delete vehicle: it has ${blocking} active or upcoming booking(s)`);
  }

  await vehicle.deleteOne();
  sendSuccess(res, { message: 'Vehicle deleted successfully', data: { _id: vehicle._id } });
});

module.exports = { createVehicle, getVehicles, getFleetStats, getVehicleById, updateVehicle, deleteVehicle };
