const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { config } = require('../config/env');

// Requires a valid "Authorization: Bearer <token>" header.
// Loads the user from the database and attaches it as req.user.
const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw ApiError.unauthorized('Not authorized, no token provided');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, config.jwtSecret);
  } catch (error) {
    const message = error.name === 'TokenExpiredError' ? 'Token has expired, please log in again' : 'Not authorized, invalid token';
    throw ApiError.unauthorized(message);
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    throw ApiError.unauthorized('User belonging to this token no longer exists');
  }

  req.user = user;
  next();
});

module.exports = { protect };
