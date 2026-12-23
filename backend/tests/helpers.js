// Test helpers: start an in-memory MongoDB (replica set or standalone),
// connect the app to it, and provide small request utilities.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_value_for_automated_tests';
process.env.AUTH_RATE_LIMIT_MAX = '10000';
process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://placeholder';

const { MongoMemoryServer, MongoMemoryReplSet } = require('mongodb-memory-server');
const request = require('supertest');
const { connectDB, disconnectDB, supportsTransactions } = require('../config/db');
const User = require('../models/User');

let mongo;

async function startDatabase({ replicaSet }) {
  mongo = replicaSet
    ? await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } })
    : await MongoMemoryServer.create();
  await connectDB(mongo.getUri('vehicle_rental_test'));
  // Make sure unique indexes exist before tests rely on them.
  const mongoose = require('mongoose');
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
}

async function stopDatabase() {
  await disconnectDB();
  if (mongo) await mongo.stop();
}

const app = require('../app');
const api = () => request(app);

function isoDate(daysFromToday) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysFromToday);
  return d.toISOString().slice(0, 10);
}

async function createAdminAndLogin(email = 'admin@test.com', password = 'Admin@123') {
  await User.create({ name: 'Admin', email, password, role: 'admin' });
  const res = await api().post('/api/auth/login').send({ email, password });
  return res.body.data.token;
}

async function registerCustomer(email, password = 'secret123') {
  const res = await api().post('/api/auth/register').send({ name: 'Customer ' + email, email, password });
  return { token: res.body.data.token, user: res.body.data.user, res };
}

module.exports = {
  startDatabase, stopDatabase, supportsTransactions, api, isoDate, createAdminAndLogin, registerCustomer,
};
