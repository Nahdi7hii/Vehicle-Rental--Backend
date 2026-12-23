// Single source of truth for every enum used by models, validators and controllers.

const ROLES = Object.freeze({ ADMIN: 'admin', CUSTOMER: 'customer' });

const FUEL_TYPES = Object.freeze(['petrol', 'diesel', 'electric', 'hybrid']);
const TRANSMISSIONS = Object.freeze(['manual', 'automatic']);
const VEHICLE_STATUSES = Object.freeze(['available', 'rented', 'maintenance']);

const BOOKING_STATUS = Object.freeze({
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  ACTIVE: 'active',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
});
const BOOKING_STATUSES = Object.freeze(Object.values(BOOKING_STATUS));

// Bookings in these statuses "hold" the vehicle for their date range.
// "pending" is included on purpose: otherwise two customers could both get a
// pending booking for the same dates and the admin would have to reject one.
const BLOCKING_BOOKING_STATUSES = Object.freeze([
  BOOKING_STATUS.PENDING,
  BOOKING_STATUS.CONFIRMED,
  BOOKING_STATUS.ACTIVE,
]);

// Allowed admin status changes: pending -> confirmed -> active -> completed.
const BOOKING_TRANSITIONS = Object.freeze({
  pending: ['confirmed', 'cancelled'],
  confirmed: ['active', 'cancelled'],
  active: ['completed'],
  completed: [],
  cancelled: [],
});

const CANCELLABLE_BOOKING_STATUSES = Object.freeze([
  BOOKING_STATUS.PENDING,
  BOOKING_STATUS.CONFIRMED,
]);

const PAYMENT_METHODS = Object.freeze(['cash', 'card', 'mobile_banking']);
const PAYMENT_STATUS = Object.freeze({
  PENDING: 'pending',
  PAID: 'paid',
  FAILED: 'failed',
  REFUNDED: 'refunded',
});
const PAYMENT_STATUSES = Object.freeze(Object.values(PAYMENT_STATUS));

// Allowed admin payment status changes in the simulation.
const PAYMENT_TRANSITIONS = Object.freeze({
  pending: ['paid', 'failed'],
  paid: ['refunded'],
  failed: [],
  refunded: [],
});

const MAX_RENTAL_DAYS = 60;
const MAX_ADVANCE_BOOKING_DAYS = 365;

module.exports = {
  ROLES,
  FUEL_TYPES,
  TRANSMISSIONS,
  VEHICLE_STATUSES,
  BOOKING_STATUS,
  BOOKING_STATUSES,
  BLOCKING_BOOKING_STATUSES,
  BOOKING_TRANSITIONS,
  CANCELLABLE_BOOKING_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  PAYMENT_STATUSES,
  PAYMENT_TRANSITIONS,
  MAX_RENTAL_DAYS,
  MAX_ADVANCE_BOOKING_DAYS,
};
