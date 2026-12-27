// Prefer the repository-root .env, with backend/.env as a legacy fallback.
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

const rootEnvPath = path.resolve(__dirname, '..', '..', '.env');
const backendEnvPath = path.resolve(__dirname, '..', '.env');
dotenv.config({ path: fs.existsSync(rootEnvPath) ? rootEnvPath : backendEnvPath });

const config = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrls: (process.env.CLIENT_URL || 'http://localhost:3000')
    .split(',')
    .map((url) => url.trim())
    .filter(Boolean),
};

function validateMongoUri(uri) {
  if (typeof uri !== 'string' || !uri.trim()) return 'MONGO_URI is required';
  if (uri !== uri.trim()) return 'MONGO_URI must not have leading or trailing whitespace';
  if (!uri.startsWith('mongodb://') && !uri.startsWith('mongodb+srv://')) {
    return 'MONGO_URI must use mongodb:// or mongodb+srv://';
  }

  try {
    const authorityStart = uri.indexOf('//') + 2;
    const slashIndex = uri.indexOf('/', authorityStart);
    const queryIndex = uri.indexOf('?', authorityStart);
    const authorityEnd = [slashIndex, queryIndex].filter((index) => index >= 0).sort((a, b) => a - b)[0];
    const authority = uri.slice(authorityStart, authorityEnd === -1 ? uri.length : authorityEnd);
    const hostPart = authority.slice(authority.lastIndexOf('@') + 1);
    const databasePath = slashIndex < 0 ? '' : uri.slice(slashIndex + 1, queryIndex < 0 ? uri.length : queryIndex);
    if (!hostPart || !databasePath) return 'MONGO_URI must include a host and database name';
    if (hostPart.includes(' ')) return 'MONGO_URI contains whitespace in its host';
  } catch (error) {
    return 'MONGO_URI is malformed';
  }

  return null;
}

function validateEnv() {
  const errors = [];

  const mongoUriError = validateMongoUri(config.mongoUri);
  if (mongoUriError) errors.push(mongoUriError);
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

module.exports = { config, validateEnv, validateMongoUri };
