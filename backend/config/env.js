// Loads variables from backend/.env and validates them once at startup.
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrls: (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((url) => url.trim())
    .filter(Boolean),
  authRateLimitMax: Number(process.env.AUTH_RATE_LIMIT_MAX) || 20,
};

function validateEnv() {
  const errors = [];

  if (!config.mongoUri) errors.push('MONGO_URI is required');
  if (!config.jwtSecret) errors.push('JWT_SECRET is required');
  if (config.jwtSecret && config.jwtSecret.length < 16) {
    errors.push('JWT_SECRET must be at least 16 characters long');
  }
  if (
    config.nodeEnv === 'production' &&
    config.jwtSecret &&
    (config.jwtSecret.length < 32 || config.jwtSecret.startsWith('change_me'))
  ) {
    errors.push('JWT_SECRET must be a strong random value (32+ chars) in production');
  }
  if (!Number.isInteger(config.port) || config.port < 1 || config.port > 65535) {
    errors.push('PORT must be a valid port number');
  }
  if (!['development', 'production', 'test'].includes(config.nodeEnv)) {
    errors.push('NODE_ENV must be development, production or test');
  }

  if (errors.length > 0) {
    throw new Error(`Invalid environment configuration:\n - ${errors.join('\n - ')}`);
  }
}

module.exports = { config, validateEnv };
