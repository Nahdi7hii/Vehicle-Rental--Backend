const express = require('express');
const {
  getCustomers, getCustomerById, updateCustomer, deleteCustomer,
} = require('../controllers/customerController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const { updateCustomerRules } = require('../validators/customerValidators');
const { mongoIdParam } = require('../validators/common');

const router = express.Router();

router.use(protect);

router.get('/', authorize('admin'), getCustomers);
router
  .route('/:id')
  .get(mongoIdParam('id'), validate, getCustomerById) // admin or self (checked in controller)
  .put(updateCustomerRules, validate, updateCustomer) // admin or self (checked in controller)
  .delete(authorize('admin'), mongoIdParam('id'), validate, deleteCustomer);

module.exports = router;
