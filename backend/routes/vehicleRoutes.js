const express = require('express');
const {
  createVehicle, getVehicles, getVehicleById, updateVehicle, deleteVehicle,
} = require('../controllers/vehicleController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const { createVehicleRules, updateVehicleRules, listVehicleRules } = require('../validators/vehicleValidators');
const { mongoIdParam } = require('../validators/common');

const router = express.Router();

router
  .route('/')
  .get(listVehicleRules, validate, getVehicles)
  .post(protect, authorize('admin'), createVehicleRules, validate, createVehicle);

router
  .route('/:id')
  .get(mongoIdParam('id'), validate, getVehicleById)
  .put(protect, authorize('admin'), updateVehicleRules, validate, updateVehicle)
  .delete(protect, authorize('admin'), mongoIdParam('id'), validate, deleteVehicle);

module.exports = router;
