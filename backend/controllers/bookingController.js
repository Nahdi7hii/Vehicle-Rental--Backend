const Booking = require('../models/Booking');
const Vehicle = require('../models/Vehicle');
const Payment = require('../models/Payment');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const calculateRentalPrice = require('../utils/calculateRentalPrice');
const { sendSuccess } = require('../utils/apiResponse');
const { getPagination, buildPagination } = require('../utils/queryHelpers');
const { todayUtc } = require('../utils/dates');
const {
  createBookingSafely,
  validateRentalDates,
  findConflicts,
  syncVehicleStatus,
} = require('../services/bookingService');
const {
  ROLES,
  BOOKING_STATUS,
  BOOKING_TRANSITIONS,
  CANCELLABLE_BOOKING_STATUSES,
  PAYMENT_STATUS,
} = require('../constants/enums');

const VEHICLE_FIELDS = 'name brand model registrationNumber image pricePerDay fuelType transmission seatingCapacity status';
const USER_FIELDS = 'name email phone';

const isAdmin = (user) => user.role === ROLES.ADMIN;

function populateBooking(query) {
  return query.populate('vehicle', VEHICLE_FIELDS).populate('user', USER_FIELDS);
}

async function loadBookingForUser(bookingId, user) {
  const booking = await populateBooking(Booking.findById(bookingId));
  if (!booking) throw ApiError.notFound('Booking not found');
  const ownerId = booking.user ? booking.user._id : null;
  if (!isAdmin(user) && String(ownerId) !== String(user._id)) {
    throw ApiError.forbidden('You can only access your own bookings');
  }
  return booking;
}

// Cancels a booking atomically and settles its payment record.
async function cancelBookingRecord(bookingId, reason) {
  const booking = await Booking.findOneAndUpdate(
    { _id: bookingId, status: { $in: CANCELLABLE_BOOKING_STATUSES } },
    { $set: { status: BOOKING_STATUS.CANCELLED, cancelledAt: new Date(), cancellationReason: reason || '' } },
    { new: true }
  );
  if (!booking) throw ApiError.conflict('Booking can no longer be cancelled');

  // Simulated settlement: paid -> refunded, pending -> failed (can no longer be paid).
  await Payment.updateOne(
    { booking: booking._id, status: PAYMENT_STATUS.PAID },
    { $set: { status: PAYMENT_STATUS.REFUNDED, refundedAt: new Date() } }
  );
  await Payment.updateOne(
    { booking: booking._id, status: PAYMENT_STATUS.PENDING },
    { $set: { status: PAYMENT_STATUS.FAILED } }
  );

  await syncVehicleStatus(booking.vehicle);
  return booking;
}

// @route  POST /api/bookings   (customer)
// Only vehicle, dates, locations and note are read from the body.
// Price, user and status are decided by the server.
const createBooking = asyncHandler(async (req, res) => {
  const { vehicle, startDate, endDate, pickupLocation, returnLocation, note } = req.body;

  const booking = await createBookingSafely({
    userId: req.user._id,
    vehicleId: vehicle,
    startDate,
    endDate,
    pickupLocation,
    returnLocation,
    note,
  });

  const populated = await populateBooking(Booking.findById(booking._id));
  sendSuccess(res, { statusCode: 201, message: 'Booking created successfully', data: populated });
});

// @route  GET /api/bookings/check-availability?vehicleId=&startDate=&endDate=   (logged in)
const checkAvailability = asyncHandler(async (req, res) => {
  const vehicleId = req.params.id || req.query.vehicleId;
  const { startDate, endDate } = req.query;
  const { start, end } = validateRentalDates(startDate, endDate);

  const vehicle = await Vehicle.findById(vehicleId);
  if (!vehicle) throw ApiError.notFound('Vehicle not found');

  const conflicts = await findConflicts(vehicle._id, start, end);
  const underMaintenance = vehicle.status === 'maintenance';
  const price = calculateRentalPrice(start, end, vehicle.pricePerDay);
  const available = conflicts.length === 0 && !underMaintenance;

  let message = 'Vehicle is available for these dates';
  if (underMaintenance) message = 'Vehicle is under maintenance';
  else if (!available) message = 'Vehicle is not available for these dates';

  sendSuccess(res, {
    message,
    data: {
      available,
      vehicle: vehicle._id,
      startDate: price.startDate,
      endDate: price.endDate,
      totalDays: price.totalDays,
      pricePerDay: price.pricePerDay,
      totalPrice: price.totalPrice,
      conflicts: conflicts.map((c) => ({ startDate: c.startDate, endDate: c.endDate })),
    },
  });
});

// @route  GET /api/bookings   (admin) ?status=&vehicle=&user=&page=&limit=
const getBookings = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.vehicle) filter.vehicle = req.query.vehicle;
  if (req.query.user) filter.user = req.query.user;

  const { page, limit, skip } = getPagination(req.query, 20, 100);
  const [bookings, total] = await Promise.all([
    populateBooking(Booking.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)),
    Booking.countDocuments(filter),
  ]);

  sendSuccess(res, {
    message: 'Bookings fetched successfully',
    data: bookings,
    pagination: buildPagination(page, limit, total),
  });
});

// @route  GET /api/bookings/my-bookings   (logged in) ?status=
const getMyBookings = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };
  if (req.query.status) filter.status = req.query.status;

  const bookings = await Booking.find(filter).populate('vehicle', VEHICLE_FIELDS).sort({ createdAt: -1 }).lean();

  const payments = await Payment.find({ booking: { $in: bookings.map((b) => b._id) } })
    .select('booking status amount paymentMethod transactionId paidAt')
    .lean();
  const paymentMap = new Map(payments.map((p) => [String(p.booking), p]));

  const data = bookings.map((b) => {
    const { __v, ...rest } = b;
    return { ...rest, payment: paymentMap.get(String(b._id)) || null };
  });

  sendSuccess(res, { message: 'Your bookings fetched successfully', data });
});

// @route  GET /api/bookings/:id   (admin or owner)
const getBookingById = asyncHandler(async (req, res) => {
  const booking = await loadBookingForUser(req.params.id, req.user);
  const payment = await Payment.findOne({ booking: booking._id });
  sendSuccess(res, { message: 'Booking fetched successfully', data: { ...booking.toJSON(), payment } });
});

// @route  PUT /api/bookings/:id/cancel   (admin or owner)
// Customers may cancel pending/confirmed bookings before the rental start day.
const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await loadBookingForUser(req.params.id, req.user);

  if (!CANCELLABLE_BOOKING_STATUSES.includes(booking.status)) {
    throw ApiError.badRequest(`A ${booking.status} booking cannot be cancelled`);
  }
  if (!isAdmin(req.user) && booking.startDate <= todayUtc()) {
    throw ApiError.badRequest('Bookings can only be cancelled before the rental start date');
  }

  await cancelBookingRecord(booking._id, req.body.reason);
  const updated = await populateBooking(Booking.findById(booking._id));
  sendSuccess(res, { message: 'Booking cancelled successfully', data: updated });
});

// @route  PUT /api/bookings/:id/status   (admin)
// pending -> confirmed -> active -> completed, or pending/confirmed -> cancelled
const updateBookingStatus = asyncHandler(async (req, res) => {
  const { status: nextStatus, reason } = req.body;

  const booking = await Booking.findById(req.params.id);
  if (!booking) throw ApiError.notFound('Booking not found');

  const allowed = BOOKING_TRANSITIONS[booking.status] || [];
  if (!allowed.includes(nextStatus)) {
    throw ApiError.badRequest(`Cannot change booking status from ${booking.status} to ${nextStatus}`);
  }

  if (nextStatus === BOOKING_STATUS.CANCELLED) {
    await cancelBookingRecord(booking._id, reason);
  } else {
    if (nextStatus === BOOKING_STATUS.ACTIVE) {
      const vehicle = await Vehicle.findById(booking.vehicle);
      if (!vehicle) throw ApiError.conflict('The vehicle for this booking no longer exists');
      if (vehicle.status === 'maintenance') throw ApiError.conflict('Vehicle is under maintenance');
      const otherActive = await Booking.exists({
        vehicle: booking.vehicle,
        status: BOOKING_STATUS.ACTIVE,
        _id: { $ne: booking._id },
      });
      if (otherActive) throw ApiError.conflict('Vehicle is currently rented in another active booking');
    }

    // Conditional update: fails if another admin changed the status meanwhile.
    const updated = await Booking.findOneAndUpdate(
      { _id: booking._id, status: booking.status },
      { $set: { status: nextStatus } },
      { new: true }
    );
    if (!updated) throw ApiError.conflict('Booking was modified by another request, please reload');

    await syncVehicleStatus(booking.vehicle);
  }

  const result = await populateBooking(Booking.findById(booking._id));
  sendSuccess(res, { message: `Booking status updated to ${nextStatus}`, data: result });
});

module.exports = {
  createBooking,
  checkAvailability,
  getBookings,
  getMyBookings,
  getBookingById,
  cancelBooking,
  updateBookingStatus,
};
