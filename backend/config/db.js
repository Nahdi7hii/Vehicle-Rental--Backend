const mongoose = require('mongoose');

// Multi-document transactions only work on a replica set or sharded cluster.
// We detect support once at connection time; the booking service uses this
// flag to choose between a real transaction and a lock-based fallback.
let transactionsSupported = false;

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
  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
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
  console.error(`MongoDB error: ${error.message}`);
});

module.exports = { connectDB, disconnectDB, supportsTransactions };
