const express = require('express');
const {
  createPayment, getPayments, getMyPayments, getPaymentById, updatePaymentStatus,
} = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const { createPaymentRules, updatePaymentStatusRules, listPaymentRules } = require('../validators/paymentValidators');
const { mongoIdParam } = require('../validators/common');

const router = express.Router();

router.use(protect);

router.get('/my-payments', getMyPayments);

router
  .route('/')
  .post(createPaymentRules, validate, createPayment) // owner or admin (checked in controller)
  .get(authorize('admin'), listPaymentRules, validate, getPayments);

router.get('/:id', mongoIdParam('id'), validate, getPaymentById);
router.put('/:id/status', authorize('admin'), updatePaymentStatusRules, validate, updatePaymentStatus);

module.exports = router;
