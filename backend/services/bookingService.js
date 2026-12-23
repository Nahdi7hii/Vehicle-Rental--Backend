/**
 * Booking availability + concurrency logic.
 *
 * Overlap rule (end date is the return day, so back-to-back rentals are allowed):
 *     existing.startDate < requested.endDate AND existing.endDate > requested.startDate
 *
 * Double-booking protection:
 *  1. Replica set (transactions available):
 *     Every booking attempt runs inside a MongoDB transaction whose FIRST write
 *     increments vehicle.bookingVersion. Two concurrent transactions on the same
 *     vehicle therefore write the same document -> MongoDB raises a WriteConflict
 *     for one of them. session.withTransaction() retries it automatically, and on
 *     the retry it sees the committed booking and rejects with 409.
 *  2. Standalone MongoDB (no transactions):
 *     A short-lived lock is taken on the vehicle document with an atomic
 *     findOneAndUpdate. Only one request can hold it at a time, so the
 *     "check for conflicts -> insert booking" steps cannot interleave.
 */
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Vehicle = require('../models/Vehicle');
const ApiError = require('../utils/ApiError');
const calculateRentalPrice = require('../utils/calculateRentalPrice');
const { toUtcDateOnly, todayUtc, addDays, daysBetween } = require('../utils/dates');
const { supportsTransactions } = require('../config/db');
const {
  BLOCKING_BOOKING_STATUSES,
  BOOKING_STATUS,
  MAX_RENTAL_DAYS,
  MAX_ADVANCE_BOOKING_DAYS,
} = require('../constants/enums');

const LOCK_TTL_MS = 10 * 1000; // lock auto-expires if a request crashes
const LOCK_MAX_WAIT_MS = 5 * 1000;
const LOCK_RETRY_MS = 50;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Validates and normalises the requested dates. Returns UTC-midnight Dates.
function validateRentalDates(startInput, endInput) {
  const start = toUtcDateOnly(startInput);
  const end = toUtcDateOnly(endInput);

  if (!start || !end) throw ApiError.badRequest('Start date and end date must be valid dates');
  if (start >= end) throw ApiError.badRequest('Start date must be before end date');

  const today = todayUtc();
  if (start < today) throw ApiError.badRequest('Rental dates cannot be in the past');
  if (start > addDays(today, MAX_ADVANCE_BOOKING_DAYS)) {
    throw ApiError.badRequest(`Bookings can be made at most ${MAX_ADVANCE_BOOKING_DAYS} days in advance`);
  }
  if (daysBetween(start, end) > MAX_RENTAL_DAYS) {
    throw ApiError.badRequest(`A rental cannot be longer than ${MAX_RENTAL_DAYS} days`);
  }

  return { start, end };
}

function overlapFilter(vehicleId, start, end, excludeBookingId) {
  const filter = {
    vehicle: vehicleId,
    status: { $in: BLOCKING_BOOKING_STATUSES },
    startDate: { $lt: end },
    endDate: { $gt: start },
  };
  if (excludeBookingId) filter._id = { $ne: excludeBookingId };
  return filter;
}

function findConflicts(vehicleId, start, end, { session = null, excludeBookingId } = {}) {
  return Booking.find(overlapFilter(vehicleId, start, end, excludeBookingId))
    .select('startDate endDate status')
    .sort({ startDate: 1 })
    .session(session)
    .lean();
}

// Shared by both strategies: runs while the vehicle is "owned" by this request.
async function createIfFree(vehicle, data, session) {
  if (!vehicle) throw ApiError.notFound('Vehicle not found');
  if (vehicle.status === 'maintenance') {
    throw ApiError.conflict('Vehicle is under maintenance and cannot be booked');
  }

  const conflicts = await findConflicts(vehicle._id, data.start, data.end, { session });
  if (conflicts.length > 0) {
    throw ApiError.conflict('Vehicle is not available for these dates');
  }

  // Price always comes from the stored vehicle, never from the client.
  const price = calculateRentalPrice(data.start, data.end, vehicle.pricePerDay);

  const [booking] = await Booking.create(
    [
      {
        user: data.userId,
        vehicle: vehicle._id,
        startDate: price.startDate,
        endDate: price.endDate,
        totalDays: price.totalDays,
        pricePerDay: price.pricePerDay,
        totalPrice: price.totalPrice,
        status: BOOKING_STATUS.PENDING,
        pickupLocation: data.pickupLocation,
        returnLocation: data.returnLocation,
        note: data.note || '',
      },
    ],
    { session }
  );
  return booking;
}

async function reserveWithTransaction(data) {
  const session = await mongoose.startSession();
  try {
    let booking;
    await session.withTransaction(async () => {
      // First write of the transaction: claims the vehicle document.
      const vehicle = await Vehicle.findByIdAndUpdate(
        data.vehicleId,
        { $inc: { bookingVersion: 1 } },
        { new: true, session }
      );
      booking = await createIfFree(vehicle, data, session);
    });
    return booking;
  } finally {
    await session.endSession();
  }
}

async function acquireVehicleLock(vehicleId) {
  const deadline = Date.now() + LOCK_MAX_WAIT_MS;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const now = new Date();
    const lockUntil = new Date(now.getTime() + LOCK_TTL_MS);
    const vehicle = await Vehicle.findOneAndUpdate(
      { _id: vehicleId, $or: [{ bookingLockUntil: null }, { bookingLockUntil: { $lte: now } }] },
      { $set: { bookingLockUntil: lockUntil }, $inc: { bookingVersion: 1 } },
      { new: true }
    );
    if (vehicle) return { vehicle, lockUntil };

    if (!(await Vehicle.exists({ _id: vehicleId }))) throw ApiError.notFound('Vehicle not found');
    if (Date.now() > deadline) {
      throw ApiError.conflict('This vehicle is being booked by someone else right now, please try again');
    }
    await sleep(LOCK_RETRY_MS + Math.floor(Math.random() * LOCK_RETRY_MS));
  }
}

async function releaseVehicleLock(vehicleId, lockUntil) {
  // Only release our own lock (it may have expired and been taken by someone else).
  await Vehicle.updateOne({ _id: vehicleId, bookingLockUntil: lockUntil }, { $set: { bookingLockUntil: null } });
}

async function reserveWithLock(data) {
  const { vehicle, lockUntil } = await acquireVehicleLock(data.vehicleId);
  try {
    return await createIfFree(vehicle, data, null);
  } finally {
    await releaseVehicleLock(vehicle._id, lockUntil);
  }
}

/**
 * Creates a booking safely.
 * @param {object} input { userId, vehicleId, startDate, endDate, pickupLocation, returnLocation, note }
 */
async function createBookingSafely(input) {
  const { start, end } = validateRentalDates(input.startDate, input.endDate);
  const data = { ...input, start, end };
  return supportsTransactions() ? reserveWithTransaction(data) : reserveWithLock(data);
}

/**
 * Sets vehicle.status to "rented" when it has an active booking and back to
 * "available" when it has none. A vehicle under maintenance is left untouched.
 */
async function syncVehicleStatus(vehicleId) {
  const vehicle = await Vehicle.findById(vehicleId);
  if (!vehicle || vehicle.status === 'maintenance') return;

  const hasActive = await Booking.exists({ vehicle: vehicleId, status: BOOKING_STATUS.ACTIVE });
  const nextStatus = hasActive ? 'rented' : 'available';
  if (vehicle.status !== nextStatus) {
    vehicle.status = nextStatus;
    await vehicle.save();
  }
}

module.exports = {
  validateRentalDates,
  overlapFilter,
  findConflicts,
  createBookingSafely,
  syncVehicleStatus,
};
