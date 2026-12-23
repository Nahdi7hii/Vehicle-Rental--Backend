// Double-booking protection on a STANDALONE MongoDB (no transactions -> lock fallback).
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const {
  startDatabase, stopDatabase, supportsTransactions, api, isoDate, createAdminAndLogin, registerCustomer,
} = require('./helpers');

const auth = (token) => ({ Authorization: `Bearer ${token}` });

describe('Booking concurrency on standalone MongoDB (lock fallback)', () => {
  let vehicleId;

  before(async () => {
    await startDatabase({ replicaSet: false });
    const adminToken = await createAdminAndLogin();
    const cat = await api().post('/api/categories').set(auth(adminToken)).send({ name: 'Sedan' });
    const v = await api().post('/api/vehicles').set(auth(adminToken)).send({
      name: 'Corolla', brand: 'Toyota', model: 'Corolla', registrationNumber: 'LOCK-1',
      category: cat.body.data._id, pricePerDay: 40, fuelType: 'petrol', transmission: 'manual',
      seatingCapacity: 5, year: 2022,
    });
    vehicleId = v.body.data._id;
  });
  after(stopDatabase);

  it('runs without transaction support', () => {
    assert.equal(supportsTransactions(), false);
  });

  it('accepts exactly one of many simultaneous overlapping bookings', async () => {
    const customers = await Promise.all(Array.from({ length: 10 }, (_, i) => registerCustomer(`lock${i}@test.com`)));
    const results = await Promise.all(customers.map((c, i) => api().post('/api/bookings').set(auth(c.token)).send({
      vehicle: vehicleId,
      startDate: isoDate(3 + (i % 2)), // ranges all overlap each other
      endDate: isoDate(6),
      pickupLocation: 'City',
      returnLocation: 'City',
    })));
    const codes = results.map((r) => r.status);
    assert.equal(codes.filter((c) => c === 201).length, 1, `codes: ${codes}`);
    assert.equal(codes.filter((c) => c === 409).length, 9, `codes: ${codes}`);
  });
});
