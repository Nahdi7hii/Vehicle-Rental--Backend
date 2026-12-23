const express = require('express');
const {
  createBooking, checkAvailability, getBookings, getMyBookings,
  getBookingById, cancelBooking, updateBookingStatus,
} = require('../controllers/bookingController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const {
  createBookingRules, availabilityRules, listBookingRules, cancelBookingRules, updateBookingStatusRules,
} = require('../validators/bookingValidators');
const { mongoIdParam } = require('../validators/common');

const router = express.Router();

router.use(protect);

// Static paths must be declared before "/:id".
router.get('/my-bookings', getMyBookings);
router.get('/check-availability', availabilityRules, validate, checkAvailability);

router
  .route('/')
  .post(authorize('customer'), createBookingRules, validate, createBooking)
  .get(authorize('admin'), listBookingRules, validate, getBookings);

router.get('/:id', mongoIdParam('id'), validate, getBookingById);
router.put('/:id/cancel', cancelBookingRules, validate, cancelBooking);
router.put('/:id/status', authorize('admin'), updateBookingStatusRules, validate, updateBookingStatus);

module.exports = router;
