const mongoose = require('mongoose');
const { BOOKING_STATUSES } = require('../constants/enums');

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true },
    // Stored as midnight UTC. endDate is the return day (not charged).
    startDate: { type: Date, required: [true, 'Start date is required'] },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
      validate: {
        validator(value) {
          return !this.startDate || value > this.startDate;
        },
        message: 'End date must be after start date',
      },
    },
    totalDays: { type: Number, required: true, min: 1 },
    // Snapshot of the vehicle price at booking time (history never changes).
    pricePerDay: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: { values: BOOKING_STATUSES, message: 'Invalid booking status' },
      default: 'pending',
    },
    pickupLocation: { type: String, trim: true, required: [true, 'Pickup location is required'], maxlength: 200 },
    returnLocation: { type: String, trim: true, required: [true, 'Return location is required'], maxlength: 200 },
    note: { type: String, trim: true, maxlength: 500, default: '' },
    cancelledAt: { type: Date, default: null },
    cancellationReason: { type: String, trim: true, maxlength: 300, default: '' },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Supports the overlap query: same vehicle, blocking status, date range.
bookingSchema.index({ vehicle: 1, status: 1, startDate: 1, endDate: 1 });
bookingSchema.index({ user: 1, createdAt: -1 });
bookingSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Booking', bookingSchema);
