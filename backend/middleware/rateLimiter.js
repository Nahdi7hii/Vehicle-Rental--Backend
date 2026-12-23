const rateLimit = require('express-rate-limit');
const { config } = require('../config/env');

const limitHandler = (req, res) => {
  res.status(429).json({ success: false, message: 'Too many requests, please try again later' });
};

// Strict limiter for login/register (brute-force protection).
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.authRateLimitMax,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: limitHandler,
});

// Generous limiter for the whole API.
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 1000,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: limitHandler,
});

module.exports = { authLimiter, apiLimiter };
