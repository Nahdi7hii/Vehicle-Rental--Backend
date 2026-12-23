const { config } = require('../config/env');

const notFound = (req, res, next) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
};

const DUPLICATE_FIELD_MESSAGES = {
  email: 'An account with this email already exists',
  registrationNumber: 'A vehicle with this registration number already exists',
  name: 'A category with this name already exists',
  booking: 'A payment already exists for this booking',
  transactionId: 'Duplicate transaction id, please retry',
};

// Central error handler: converts every error into { success: false, message }.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors && err.name === 'ApiError' ? err.errors : undefined;

  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || err.keyPattern || {})[0];
    message = DUPLICATE_FIELD_MESSAGES[field] || `Duplicate value for ${field}`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    message = errors[0] ? errors[0].message : 'Validation failed';
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Malformed JSON in request body';
  } else if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body is too large';
  }

  if (statusCode >= 500) {
    console.error(err);
    if (config.nodeEnv === 'production') message = 'Internal Server Error';
  }

  const body = { success: false, message };
  if (errors) body.errors = errors;
  if (config.nodeEnv === 'development' && statusCode >= 500) body.stack = err.stack;

  res.status(statusCode).json(body);
};

module.exports = { notFound, errorHandler };
