const User = require('../models/User');
const Booking = require('../models/Booking');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { escapeRegex, getPagination, buildPagination } = require('../utils/queryHelpers');
const { ROLES, BLOCKING_BOOKING_STATUSES } = require('../constants/enums');

const isAdmin = (user) => user.role === ROLES.ADMIN;

function assertSelfOrAdmin(reqUser, targetId) {
  if (!isAdmin(reqUser) && String(reqUser._id) !== String(targetId)) {
    throw ApiError.forbidden('You can only access your own profile');
  }
}

// @route  GET /api/customers   (admin) ?search=&page=&limit=
const getCustomers = asyncHandler(async (req, res) => {
  const filter = { role: ROLES.CUSTOMER };
  if (req.query.search && String(req.query.search).trim()) {
    const regex = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const { page, limit, skip } = getPagination(req.query, 20, 100);
  const [customers, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  sendSuccess(res, {
    message: 'Customers fetched successfully',
    data: customers,
    pagination: buildPagination(page, limit, total),
  });
});

// @route  GET /api/customers/:id   (admin, or the customer themself)
const getCustomerById = asyncHandler(async (req, res) => {
  assertSelfOrAdmin(req.user, req.params.id);

  const customer = await User.findById(req.params.id);
  if (!customer) throw ApiError.notFound('Customer not found');

  const bookingCount = await Booking.countDocuments({ user: customer._id });
  sendSuccess(res, { message: 'Customer fetched successfully', data: { ...customer.toJSON(), bookingCount } });
});

// @route  PUT /api/customers/:id   (admin, or the customer themself)
// Only name, email, phone and address can change. Role and password are ignored here.
const updateCustomer = asyncHandler(async (req, res) => {
  assertSelfOrAdmin(req.user, req.params.id);

  const customer = await User.findById(req.params.id);
  if (!customer) throw ApiError.notFound('Customer not found');

  const { name, email, phone, address } = req.body;

  if (email !== undefined && email !== customer.email) {
    if (await User.exists({ email, _id: { $ne: customer._id } })) {
      throw ApiError.conflict('An account with this email already exists');
    }
    customer.email = email;
  }
  if (name !== undefined) customer.name = name;
  if (phone !== undefined) customer.phone = phone;
  if (address !== undefined) customer.address = address;

  await customer.save();
  sendSuccess(res, { message: 'Profile updated successfully', data: customer });
});

// @route  DELETE /api/customers/:id   (admin)
// Blocked while the customer has pending, confirmed or active bookings.
const deleteCustomer = asyncHandler(async (req, res) => {
  const customer = await User.findById(req.params.id);
  if (!customer) throw ApiError.notFound('Customer not found');
  if (customer.role !== ROLES.CUSTOMER) throw ApiError.badRequest('Only customer accounts can be deleted here');

  const openBookings = await Booking.countDocuments({
    user: customer._id,
    status: { $in: BLOCKING_BOOKING_STATUSES },
  });
  if (openBookings > 0) {
    throw ApiError.conflict(`Cannot delete customer: they have ${openBookings} open booking(s)`);
  }

  await customer.deleteOne();
  sendSuccess(res, { message: 'Customer deleted successfully', data: { _id: customer._id } });
});

module.exports = { getCustomers, getCustomerById, updateCustomer, deleteCustomer };
