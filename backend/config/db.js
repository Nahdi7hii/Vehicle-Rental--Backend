const mongoose = require('mongoose');
const dns = require('node:dns/promises');

// Multi-document transactions only work on a replica set or sharded cluster.
// We detect support once at connection time; the booking service uses this
// flag to choose between a real transaction and a lock-based fallback.
let transactionsSupported = false;
let activeMongoUri = '';

function getErrorDetails(error) {
  const details = [];
  let current = error;
  while (current && !details.includes(current)) {
    details.push(current);
    current = current.cause;
  }
  return details;
}

function safeErrorText(error, uri) {
  return getErrorDetails(error)
    .map((item) => `${item.name || ''} ${item.code || ''} ${item.message || ''}`)
    .join(' ')
    .replace(uri, '[MONGO_URI redacted]')
    .replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, '[MONGO_URI redacted]')
    .replace(/(password|passwd|pwd)\s*[:=]\s*[^,\s;]+/gi, '$1=[redacted]');
}

function formatConnectionError(error, uri) {
  const details = safeErrorText(error, uri);
  const isSrvUri = uri.startsWith('mongodb+srv://');
  if (isSrvUri && /querySrv|ENOTFOUND|ECONNREFUSED|ESERVFAIL|ETIMEOUT/i.test(details)) {
    return [
      'MongoDB DNS SRV lookup failed.',
      `Underlying error: ${details}`,
      'Try USE_PUBLIC_DNS=true in the active .env to opt in to public DNS, or use the standard mongodb:// connection string from Atlas.',
    ].join('\n');
  }
  if (/bad auth|authentication failed|auth failed|code.?18/i.test(details)) {
    return [
      'MongoDB authentication failed.',
      `Underlying error: ${details}`,
      'Verify the Atlas Database Access user (not an Atlas project/admin role) and URL-encode password characters such as @, #, :, /, ?, and %.',
    ].join('\n');
  }
  if (/server selection|timed out|timeout|ECONNREFUSED|ETIMEDOUT|TLS|SSL|alert internal error/i.test(details)) {
    return [
      'MongoDB server selection/network connection failed.',
      `Underlying error: ${details}`,
      'Check Atlas Network Access → IP Access List (Add Current IP Address), confirm the cluster is not paused, allow outbound port 27017, disable VPN/firewall restrictions, and sync the Windows clock.',
    ].join('\n');
  }
  return `MongoDB connection failed.\nUnderlying error: ${details}`;
}

async function detectTransactionSupport(db) {
  try {
    const info = await db.admin().command({ hello: 1 });
    return Boolean(info.setName) || info.msg === 'isdbgrid';
  } catch (error) {
    // Older servers only understand "isMaster".
    const info = await db.admin().command({ isMaster: 1 });
    return Boolean(info.setName) || info.msg === 'isdbgrid';
  }
}

async function connectDB(uri) {
  if (typeof uri !== 'string' || !uri.trim()) {
    throw new Error('MONGO_URI is missing. Add a valid MongoDB URI to the repository-root .env (or backend/.env fallback).');
  }
  if (uri !== uri.trim() || (!uri.startsWith('mongodb://') && !uri.startsWith('mongodb+srv://'))) {
    throw new Error('MONGO_URI is malformed. Use a valid mongodb:// or mongodb+srv:// URI without surrounding whitespace.');
  }

  activeMongoUri = uri;
  if (process.env.USE_PUBLIC_DNS === 'true') {
    dns.setServers(['8.8.8.8', '8.8.4.4']);
    console.warn('USE_PUBLIC_DNS=true: DNS resolver set to 8.8.8.8 and 8.8.4.4');
  }
  mongoose.set('strictQuery', true);

  let conn;
  try {
    conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  } catch (error) {
    const diagnostic = formatConnectionError(error, uri);
    const wrapped = new Error(diagnostic, { cause: error });
    wrapped.name = error.name || 'MongoDBConnectionError';
    throw wrapped;
  }
  transactionsSupported = await detectTransactionSupport(conn.connection.db);

  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  console.log(
    transactionsSupported
      ? 'MongoDB transactions: enabled (replica set detected)'
      : 'MongoDB transactions: unavailable (standalone server) - using vehicle lock fallback for bookings'
  );
  return conn;
}

async function disconnectDB() {
  await mongoose.connection.close();
}

function supportsTransactions() {
  return transactionsSupported;
}

mongoose.connection.on('disconnected', () => {
  console.warn('MongoDB disconnected');
});

mongoose.connection.on('error', (error) => {
  console.error(`MongoDB connection event: ${safeErrorText(error, activeMongoUri)}`);
});

module.exports = { connectDB, disconnectDB, supportsTransactions };
