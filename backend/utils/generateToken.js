const jwt = require('jsonwebtoken');
const { config } = require('../config/env');

// Only the user id is stored in the token. The role is always re-read from
// the database in authMiddleware, so a changed role takes effect immediately.
function generateToken(userId) {
  return jwt.sign({ id: String(userId) }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

module.exports = generateToken;
