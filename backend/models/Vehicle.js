const mongoose = require('mongoose');
const { FUEL_TYPES, TRANSMISSIONS, VEHICLE_STATUSES } = require('../constants/enums');

const currentYear = new Date().getFullYear();

const vehicleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Vehicle name is required'],
      trim: true,
      maxlength: [100, 'Vehicle name cannot exceed 100 characters'],
    },
    brand: { type: String, required: [true, 'Brand is required'], trim: true, maxlength: 50 },
    model: { type: String, required: [true, 'Model is required'], trim: true, maxlength: 50 },
    registrationNumber: {
      type: String,
      required: [true, 'Registration number is required'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 30,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    image: { type: String, trim: true, maxlength: 500, default: '' },
    location: { type: String, trim: true, maxlength: 100, default: '' },
    features: { type: [{ type: String, trim: true, maxlength: 50 }], default: [] },
    pricePerDay: {
      type: Number,
      required: [true, 'Price per day is required'],
      min: [1, 'Price per day must be at least 1'],
    },
    fuelType: {
      type: String,
      required: [true, 'Fuel type is required'],
      enum: { values: FUEL_TYPES, message: 'Fuel type must be petrol, diesel, electric or hybrid' },
    },
    transmission: {
      type: String,
      required: [true, 'Transmission is required'],
      enum: { values: TRANSMISSIONS, message: 'Transmission must be manual or automatic' },
    },
    seatingCapacity: {
      type: Number,
      required: [true, 'Seating capacity is required'],
      min: [1, 'Seating capacity must be at least 1'],
      max: [60, 'Seating capacity cannot exceed 60'],
    },
    year: {
      type: Number,
      required: [true, 'Year is required'],
      min: [1980, 'Year must be 1980 or later'],
      max: [currentYear + 1, `Year cannot be later than ${currentYear + 1}`],
    },
    status: {
      type: String,
      enum: { values: VEHICLE_STATUSES, message: 'Status must be available, rented or maintenance' },
      default: 'available',
    },

    // ---- Internal concurrency fields (never sent to clients) ----
    // Incremented inside every booking transaction so that two concurrent
    // transactions for the same vehicle produce a write conflict.
    bookingVersion: { type: Number, default: 0, select: false },
    // Short-lived lock used when MongoDB transactions are unavailable.
    bookingLockUntil: { type: Date, default: null, select: false },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.__v;
        delete ret.bookingVersion;
        delete ret.bookingLockUntil;
        return ret;
      },
    },
  }
);

vehicleSchema.index({ category: 1 });
vehicleSchema.index({ status: 1, pricePerDay: 1 });
vehicleSchema.index({ fuelType: 1, transmission: 1, seatingCapacity: 1 });
vehicleSchema.index({ name: 1, brand: 1, model: 1 });

module.exports = mongoose.model('Vehicle', vehicleSchema);
