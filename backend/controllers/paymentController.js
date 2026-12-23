/**
 * SIMULATED payments only. No real card or mobile-banking processing happens.
 * A payment record is created as "pending"; an admin marks it paid/failed/refunded.
 */
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const generateTransactionId = require('../utils/generateTransactionId');
const { sendSuccess } = require('../utils/apiResponse');
const { getPagination, buildPagination } = require('../utils/queryHelpers');
const { ROLES, BOOKING_STATUS, PAYMENT_STATUS, PAYMENT_TRANSITIONS } = require('../constants/enums');

const isAdmin = (user) => user.role === ROLES.ADMIN;

function populatePayment(query) {
  return query
    .populate({
      path: 'booking',
      select: 'vehicle startDate endDate totalDays totalPrice status',
      populate: { path: 'vehicle', select: 'name brand model registrationNumber' },
    })
    .populate('user', 'name email');
}

// @route  POST /api/payments   (customer for own booking, or admin)
// Body: { booking, paymentMethod }. The amount is always the booking's totalPrice.
const createPayment = asyncHandler(async (req, res) => {
  const { booking: bookingId, paymentMethod } = req.body;

  const booking = await Booking.findById(bookingId);
  if (!booking) throw ApiError.notFound('Booking not found');
  if (!isAdmin(req.user) && String(booking.user) !== String(req.user._id)) {
    throw ApiError.forbidden('You can only pay for your own bookings');
  }
  if (booking.status === BOOKING_STATUS.CANCELLED) {
    throw ApiError.badRequest('Cannot create a payment for a cancelled booking');
  }

  const existing = await Payment.findOne({ booking: booking._id });
  let payment;
  let statusCode = 201;

  if (existing) {
    if (existing.status !== PAYMENT_STATUS.FAILED) {
      throw ApiError.conflict(`A payment for this booking already exists (status: ${existing.status})`);
    }
    // Retry a failed payment. Conditional update prevents two retries racing.
    payment = await Payment.findOneAndUpdate(
      { _id: existing._id, status: PAYMENT_STATUS.FAILED },
      {
        $set: {
          status: PAYMENT_STATUS.PENDING,
          paymentMethod,
          amount: booking.totalPrice,
          transactionId: generateTransactionId(),
          paidAt: null,
        },
      },
      { new: true }
    );
    if (!payment) throw ApiError.conflict('Payment is already being processed');
    statusCode = 200;
  } else {
    // The unique index on "booking" rejects a concurrent duplicate with 409.
    payment = await Payment.create({
      booking: booking._id,
      user: booking.user,
      amount: booking.totalPrice,
      paymentMethod,
      transactionId: generateTransactionId(),
      status: PAYMENT_STATUS.PENDING,
    });
  }

  const populated = await populatePayment(Payment.findById(payment._id));
  sendSuccess(res, {
    statusCode,
    message: statusCode === 201 ? 'Payment created successfully (simulated)' : 'Failed payment re-submitted (simulated)',
    data: populated,
  });
});

// @route  GET /api/payments   (admin) ?status=&paymentMethod=&page=&limit=
const getPayments = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.paymentMethod) filter.paymentMethod = req.query.paymentMethod;

  const { page, limit, skip } = getPagination(req.query, 20, 100);
  const [payments, total] = await Promise.all([
    populatePayment(Payment.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)),
    Payment.countDocuments(filter),
  ]);

  sendSuccess(res, {
    message: 'Payments fetched successfully',
    data: payments,
    pagination: buildPagination(page, limit, total),
  });
});

// @route  GET /api/payments/my-payments   (logged in)
const getMyPayments = asyncHandler(async (req, res) => {
  const payments = await populatePayment(Payment.find({ user: req.user._id }).sort({ createdAt: -1 }));
  sendSuccess(res, { message: 'Your payments fetched successfully', data: payments });
});

// @route  GET /api/payments/:id   (admin or owner)
const getPaymentById = asyncHandler(async (req, res) => {
  const payment = await populatePayment(Payment.findById(req.params.id));
  if (!payment) throw ApiError.notFound('Payment not found');

  const ownerId = payment.user ? payment.user._id : null;
  if (!isAdmin(req.user) && String(ownerId) !== String(req.user._id)) {
    throw ApiError.forbidden('You can only view your own payments');
  }
  sendSuccess(res, { message: 'Payment fetched successfully', data: payment });
});

// @route  PUT /api/payments/:id/status   (admin)
// pending -> paid | failed, paid -> refunded
const updatePaymentStatus = asyncHandler(async (req, res) => {
  const { status: nextStatus } = req.body;

  const payment = await Payment.findById(req.params.id);
  if (!payment) throw ApiError.notFound('Payment not found');

  const allowed = PAYMENT_TRANSITIONS[payment.status] || [];
  if (!allowed.includes(nextStatus)) {
    throw ApiError.badRequest(`Cannot change payment status from ${payment.status} to ${nextStatus}`);
  }

  if (nextStatus === PAYMENT_STATUS.PAID) {
    const booking = await Booking.findById(payment.booking).select('status');
    if (!booking || booking.status === BOOKING_STATUS.CANCELLED) {
      throw ApiError.badRequest('Cannot mark a payment as paid for a cancelled or missing booking');
    }
  }

  const set = { status: nextStatus };
  if (nextStatus === PAYMENT_STATUS.PAID) set.paidAt = new Date();
  if (nextStatus === PAYMENT_STATUS.REFUNDED) set.refundedAt = new Date();

  // Only succeeds if the status is still what we read -> no double processing.
  const updated = await Payment.findOneAndUpdate(
    { _id: payment._id, status: payment.status },
    { $set: set },
    { new: true }
  );
  if (!updated) throw ApiError.conflict('Payment was already processed by another request');

  const populated = await populatePayment(Payment.findById(updated._id));
  sendSuccess(res, { message: `Payment marked as ${nextStatus}`, data: populated });
});

module.exports = { createPayment, getPayments, getMyPayments, getPaymentById, updatePaymentStatus };
