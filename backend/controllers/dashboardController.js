const Vehicle = require('../models/Vehicle');
const User = require('../models/User');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { ROLES, BOOKING_STATUSES, VEHICLE_STATUSES, PAYMENT_STATUS } = require('../constants/enums');

// Converts [{ _id: 'pending', count: 3 }] into { pending: 3, confirmed: 0, ... }
function countsToObject(rows, keys) {
  const result = Object.fromEntries(keys.map((k) => [k, 0]));
  rows.forEach((row) => {
    if (row._id in result) result[row._id] = row.count;
  });
  return result;
}

// @route  GET /api/dashboard/stats   (admin)
const getDashboardStats = asyncHandler(async (req, res) => {
  const [
    totalVehicles,
    vehicleStatusRows,
    totalCustomers,
    totalBookings,
    bookingStatusRows,
    revenueRows,
    recentBookings,
    mostRented,
  ] = await Promise.all([
    Vehicle.countDocuments(),
    Vehicle.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    User.countDocuments({ role: ROLES.CUSTOMER }),
    Booking.countDocuments(),
    Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Payment.aggregate([
      { $match: { status: PAYMENT_STATUS.PAID } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Booking.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('vehicle', 'name brand model registrationNumber')
      .populate('user', 'name email'),
    Booking.aggregate([
      { $match: { status: { $in: ['confirmed', 'active', 'completed'] } } },
      { $group: { _id: '$vehicle', bookings: { $sum: 1 }, rentalDays: { $sum: '$totalDays' }, revenue: { $sum: '$totalPrice' } } },
      { $sort: { bookings: -1, rentalDays: -1 } },
      { $limit: 5 },
      { $lookup: { from: 'vehicles', localField: '_id', foreignField: '_id', as: 'vehicle' } },
      { $unwind: { path: '$vehicle', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          vehicleId: '$_id',
          name: { $ifNull: ['$vehicle.name', 'Deleted vehicle'] },
          brand: '$vehicle.brand',
          model: '$vehicle.model',
          registrationNumber: '$vehicle.registrationNumber',
          bookings: 1,
          rentalDays: 1,
          revenue: 1,
        },
      },
    ]),
  ]);

  const vehicleCounts = countsToObject(vehicleStatusRows, VEHICLE_STATUSES);
  const bookingCounts = countsToObject(bookingStatusRows, BOOKING_STATUSES);
  const revenue = revenueRows[0] || { total: 0, count: 0 };

  sendSuccess(res, {
    message: 'Dashboard statistics fetched successfully',
    data: {
      vehicles: {
        total: totalVehicles,
        available: vehicleCounts.available,
        rented: vehicleCounts.rented,
        maintenance: vehicleCounts.maintenance,
      },
      customers: { total: totalCustomers },
      bookings: {
        total: totalBookings,
        pending: bookingCounts.pending,
        confirmed: bookingCounts.confirmed,
        active: bookingCounts.active,
        completed: bookingCounts.completed,
        cancelled: bookingCounts.cancelled,
      },
      revenue: {
        total: Math.round(revenue.total * 100) / 100,
        paidPayments: revenue.count,
      },
      recentBookings,
      mostRentedVehicles: mostRented,
    },
  });
});

module.exports = { getDashboardStats };
