// Full API workflow against a single-node replica set (transactions enabled).
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const {
  startDatabase, stopDatabase, supportsTransactions, api, isoDate, createAdminAndLogin, registerCustomer,
} = require('./helpers');
const calculateRentalPrice = require('../utils/calculateRentalPrice');

const auth = (token) => ({ Authorization: `Bearer ${token}` });

describe('calculateRentalPrice', () => {
  it('charges per calendar day, return day excluded', () => {
    const r = calculateRentalPrice('2030-03-10', '2030-03-13', 45.5);
    assert.equal(r.totalDays, 3);
    assert.equal(r.totalPrice, 136.5);
  });
  it('rejects end date before or equal to start date', () => {
    assert.throws(() => calculateRentalPrice('2030-03-10', '2030-03-10', 10), /before end date/);
  });
});

describe('Vehicle Rental API (replica set, transactions)', () => {
  let adminToken;
  let customer;
  let otherCustomer;
  let categoryId;
  let vehicleId;
  let bookingId;
  let paymentId;

  before(async () => {
    await startDatabase({ replicaSet: true });
    adminToken = await createAdminAndLogin();
  });
  after(stopDatabase);

  it('uses MongoDB transactions on a replica set', () => {
    assert.equal(supportsTransactions(), true);
  });

  it('registers a customer (role forced to customer, no password in response)', async () => {
    const res = await api().post('/api/auth/register')
      .send({ name: 'Alice', email: 'alice@test.com', password: 'secret123', role: 'admin' });
    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.user.role, 'customer');
    assert.equal(res.body.data.user.password, undefined);
    customer = { token: res.body.data.token, id: res.body.data.user._id };
  });

  it('rejects duplicate email with 409 and invalid input with 400', async () => {
    const dup = await api().post('/api/auth/register').send({ name: 'Alice', email: 'alice@test.com', password: 'secret123' });
    assert.equal(dup.status, 409);
    const bad = await api().post('/api/auth/register').send({ name: 'A', email: 'nope', password: '1' });
    assert.equal(bad.status, 400);
    assert.equal(bad.body.success, false);
    assert.ok(bad.body.errors.length >= 3);
  });

  it('logs in as customer and rejects a wrong password', async () => {
    const ok = await api().post('/api/auth/login').send({ email: 'alice@test.com', password: 'secret123' });
    assert.equal(ok.status, 200);
    assert.ok(ok.body.data.token);
    const bad = await api().post('/api/auth/login').send({ email: 'alice@test.com', password: 'wrong-pass' });
    assert.equal(bad.status, 401);
  });

  it('returns the current user and requires a token', async () => {
    const me = await api().get('/api/auth/me').set(auth(customer.token));
    assert.equal(me.status, 200);
    assert.equal(me.body.data.email, 'alice@test.com');
    const anon = await api().get('/api/auth/me');
    assert.equal(anon.status, 401);
  });

  it('blocks a customer from admin routes with 403', async () => {
    const res = await api().get('/api/dashboard/stats').set(auth(customer.token));
    assert.equal(res.status, 403);
    const res2 = await api().post('/api/categories').set(auth(customer.token)).send({ name: 'Hack' });
    assert.equal(res2.status, 403);
  });

  it('creates a category as admin and rejects a case-insensitive duplicate', async () => {
    const res = await api().post('/api/categories').set(auth(adminToken)).send({ name: 'SUV', description: 'Sport utility' });
    assert.equal(res.status, 201);
    categoryId = res.body.data._id;
    const dup = await api().post('/api/categories').set(auth(adminToken)).send({ name: 'suv' });
    assert.equal(dup.status, 409);
  });

  it('creates a vehicle as admin', async () => {
    const res = await api().post('/api/vehicles').set(auth(adminToken)).send({
      name: 'Toyota RAV4', brand: 'Toyota', model: 'RAV4', registrationNumber: 'abc-123',
      category: categoryId, pricePerDay: 80, fuelType: 'hybrid', transmission: 'automatic',
      seatingCapacity: 5, year: 2023,
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.registrationNumber, 'ABC-123');
    assert.equal(res.body.data.bookingVersion, undefined);
    vehicleId = res.body.data._id;
  });

  it('validates vehicle input', async () => {
    const res = await api().post('/api/vehicles').set(auth(adminToken)).send({ name: 'X', fuelType: 'steam' });
    assert.equal(res.status, 400);
  });

  it('cannot delete a category that is assigned to vehicles', async () => {
    const res = await api().delete(`/api/categories/${categoryId}`).set(auth(adminToken));
    assert.equal(res.status, 409);
  });

  it('lists, searches and filters vehicles', async () => {
    const all = await api().get('/api/vehicles?available=true');
    assert.equal(all.status, 200);
    assert.equal(all.body.data.length, 1);
    assert.equal(all.body.pagination.total, 1);
    const search = await api().get('/api/vehicles?search=rav&fuelType=hybrid&minPrice=50&maxPrice=100&sort=-pricePerDay');
    assert.equal(search.body.data.length, 1);
    const none = await api().get('/api/vehicles?transmission=manual');
    assert.equal(none.body.data.length, 0);
    const ascending = await api().get('/api/vehicles?sort=price_asc');
    assert.equal(ascending.status, 200);
    assert.equal(ascending.body.data[0]._id, vehicleId);
    const newest = await api().get('/api/vehicles?sort=newest');
    assert.equal(newest.status, 200);

    const stats = await api().get('/api/vehicles/stats');
    assert.equal(stats.status, 200);
    assert.deepEqual(stats.body.data, {
      totalVehicles: 1,
      availableVehicles: 1,
      categoryCount: 1,
      startingPricePerDay: 80,
    });
  });

  it('creates a booking with the server-side price', async () => {
    const res = await api().post('/api/bookings').set(auth(customer.token)).send({
      vehicle: vehicleId, startDate: isoDate(5), endDate: isoDate(8),
      pickupLocation: 'Airport', returnLocation: 'Airport', totalPrice: 1, status: 'completed',
    });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.data.totalDays, 3);
    assert.equal(res.body.data.pricePerDay, 80);
    assert.equal(res.body.data.totalPrice, 240);
    assert.equal(res.body.data.status, 'pending');
    bookingId = res.body.data._id;
  });

  it('rejects an overlapping booking with 409', async () => {
    otherCustomer = await registerCustomer('bob@test.com');
    const res = await api().post('/api/bookings').set(auth(otherCustomer.token)).send({
      vehicle: vehicleId, startDate: isoDate(7), endDate: isoDate(10), pickupLocation: 'City', returnLocation: 'City',
    });
    assert.equal(res.status, 409);
    assert.equal(res.body.message, 'Vehicle is not available for these dates');
  });

  it('allows a back-to-back, non-overlapping booking', async () => {
    const res = await api().post('/api/bookings').set(auth(otherCustomer.token)).send({
      vehicle: vehicleId, startDate: isoDate(8), endDate: isoDate(10), pickupLocation: 'City', returnLocation: 'City',
    });
    assert.equal(res.status, 201);
  });

  it('rejects past dates and reversed dates with 400', async () => {
    const past = await api().post('/api/bookings').set(auth(customer.token)).send({
      vehicle: vehicleId, startDate: isoDate(-2), endDate: isoDate(1), pickupLocation: 'City', returnLocation: 'City',
    });
    assert.equal(past.status, 400);
    const reversed = await api().post('/api/bookings').set(auth(customer.token)).send({
      vehicle: vehicleId, startDate: isoDate(20), endDate: isoDate(18), pickupLocation: 'City', returnLocation: 'City',
    });
    assert.equal(reversed.status, 400);
  });

  it('reports availability through check-availability', async () => {
    const busy = await api().get(`/api/bookings/check-availability?vehicleId=${vehicleId}&startDate=${isoDate(6)}&endDate=${isoDate(7)}`)
      .set(auth(customer.token));
    assert.equal(busy.status, 200);
    assert.equal(busy.body.data.available, false);
    const free = await api().get(`/api/bookings/check-availability?vehicleId=${vehicleId}&startDate=${isoDate(30)}&endDate=${isoDate(32)}`)
      .set(auth(customer.token));
    assert.equal(free.body.data.available, true);
    assert.equal(free.body.data.totalPrice, 160);

    const publicCheck = await api().get(`/api/vehicles/${vehicleId}/availability?startDate=${isoDate(30)}&endDate=${isoDate(32)}`);
    assert.equal(publicCheck.status, 200);
    assert.equal(publicCheck.body.data.available, true);
    assert.equal(publicCheck.body.data.totalPrice, 160);
    const invalidId = await api().get(`/api/vehicles/not-an-id/availability?startDate=${isoDate(30)}&endDate=${isoDate(32)}`);
    assert.equal(invalidId.status, 400);
  });

  it('hides booked vehicles when filtering by dates', async () => {
    const res = await api().get(`/api/vehicles?startDate=${isoDate(6)}&endDate=${isoDate(7)}`);
    assert.equal(res.body.data.length, 0);
    const res2 = await api().get(`/api/vehicles?startDate=${isoDate(30)}&endDate=${isoDate(31)}`);
    assert.equal(res2.body.data.length, 1);
  });

  it("forbids reading or cancelling another customer's booking", async () => {
    const read = await api().get(`/api/bookings/${bookingId}`).set(auth(otherCustomer.token));
    assert.equal(read.status, 403);
    const cancel = await api().put(`/api/bookings/${bookingId}/cancel`).set(auth(otherCustomer.token));
    assert.equal(cancel.status, 403);
  });

  it('lists my bookings only', async () => {
    const res = await api().get('/api/bookings/my-bookings').set(auth(customer.token));
    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 1);
  });

  it('creates a simulated payment and rejects a duplicate', async () => {
    const res = await api().post('/api/payments').set(auth(customer.token)).send({ booking: bookingId, paymentMethod: 'card', amount: 1 });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.amount, 240);
    assert.equal(res.body.data.status, 'pending');
    assert.match(res.body.data.transactionId, /^TXN-/);
    paymentId = res.body.data._id;
    const dup = await api().post('/api/payments').set(auth(customer.token)).send({ booking: bookingId, paymentMethod: 'cash' });
    assert.equal(dup.status, 409);
  });

  it('only admins can mark payments as paid, and only once', async () => {
    const cust = await api().put(`/api/payments/${paymentId}/status`).set(auth(customer.token)).send({ status: 'paid' });
    assert.equal(cust.status, 403);
    const results = await Promise.all([
      api().put(`/api/payments/${paymentId}/status`).set(auth(adminToken)).send({ status: 'paid' }),
      api().put(`/api/payments/${paymentId}/status`).set(auth(adminToken)).send({ status: 'paid' }),
    ]);
    const codes = results.map((r) => r.status).sort();
    assert.deepEqual(codes, [200, 409]);
    const mine = await api().get('/api/payments/my-payments').set(auth(customer.token));
    assert.equal(mine.body.data[0].status, 'paid');
  });

  it('moves a booking through confirmed -> active -> completed and syncs vehicle status', async () => {
    const bad = await api().put(`/api/bookings/${bookingId}/status`).set(auth(adminToken)).send({ status: 'completed' });
    assert.equal(bad.status, 400);
    const c = await api().put(`/api/bookings/${bookingId}/status`).set(auth(adminToken)).send({ status: 'confirmed' });
    assert.equal(c.status, 200);
    const a = await api().put(`/api/bookings/${bookingId}/status`).set(auth(adminToken)).send({ status: 'active' });
    assert.equal(a.status, 200);
    let v = await api().get(`/api/vehicles/${vehicleId}`);
    assert.equal(v.body.data.status, 'rented');

    const del = await api().delete(`/api/vehicles/${vehicleId}`).set(auth(adminToken));
    assert.equal(del.status, 409);

    const done = await api().put(`/api/bookings/${bookingId}/status`).set(auth(adminToken)).send({ status: 'completed' });
    assert.equal(done.status, 200);
    v = await api().get(`/api/vehicles/${vehicleId}`);
    assert.equal(v.body.data.status, 'available');
  });

  it('cancels an eligible booking and frees the dates', async () => {
    const b = await api().post('/api/bookings').set(auth(customer.token)).send({
      vehicle: vehicleId, startDate: isoDate(40), endDate: isoDate(42), pickupLocation: 'City', returnLocation: 'City',
    });
    assert.equal(b.status, 201);
    const cancel = await api().put(`/api/bookings/${b.body.data._id}/cancel`).set(auth(customer.token)).send({ reason: 'Plans changed' });
    assert.equal(cancel.status, 200);
    assert.equal(cancel.body.data.status, 'cancelled');
    const again = await api().put(`/api/bookings/${b.body.data._id}/cancel`).set(auth(customer.token));
    assert.equal(again.status, 400);
    const rebook = await api().post('/api/bookings').set(auth(otherCustomer.token)).send({
      vehicle: vehicleId, startDate: isoDate(40), endDate: isoDate(42), pickupLocation: 'City', returnLocation: 'City',
    });
    assert.equal(rebook.status, 201);
  });

  it('prevents double booking under concurrent requests', async () => {
    const customers = await Promise.all(Array.from({ length: 8 }, (_, i) => registerCustomer(`race${i}@test.com`)));
    const results = await Promise.all(customers.map((c) => api().post('/api/bookings').set(auth(c.token)).send({
      vehicle: vehicleId, startDate: isoDate(50), endDate: isoDate(53), pickupLocation: 'City', returnLocation: 'City',
    })));
    const codes = results.map((r) => r.status);
    assert.equal(codes.filter((c) => c === 201).length, 1, `codes: ${codes}`);
    assert.equal(codes.filter((c) => c === 409).length, 7, `codes: ${codes}`);
  });

  it('returns dashboard statistics from real data', async () => {
    const res = await api().get('/api/dashboard/stats').set(auth(adminToken));
    assert.equal(res.status, 200);
    const d = res.body.data;
    assert.equal(d.vehicles.total, 1);
    assert.equal(d.vehicles.available, 1);
    assert.equal(d.customers.total, 10);
    assert.equal(d.bookings.total, 5);
    assert.equal(d.bookings.completed, 1);
    assert.equal(d.bookings.cancelled, 1);
    assert.equal(d.bookings.pending, 3);
    assert.equal(d.revenue.total, 240);
    assert.equal(d.recentBookings.length, 5);
    assert.equal(d.mostRentedVehicles[0].bookings, 1);
  });

  it('lets a customer update their profile but not their role', async () => {
    const res = await api().put(`/api/customers/${customer.id}`).set(auth(customer.token)).send({ phone: '+880 1700 000000', role: 'admin' });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.role, 'customer');
    assert.equal(res.body.data.phone, '+880 1700 000000');
    const other = await api().put(`/api/customers/${customer.id}`).set(auth(otherCustomer.token)).send({ name: 'Hacker' });
    assert.equal(other.status, 403);
    const list = await api().get('/api/customers').set(auth(customer.token));
    assert.equal(list.status, 403);
  });

  it('changes password and logs in with the new one', async () => {
    const res = await api().put('/api/auth/change-password').set(auth(customer.token))
      .send({ currentPassword: 'secret123', newPassword: 'newSecret456' });
    assert.equal(res.status, 200);
    const login = await api().post('/api/auth/login').send({ email: 'alice@test.com', password: 'newSecret456' });
    assert.equal(login.status, 200);
  });

  it('strips NoSQL injection operators from input', async () => {
    const res = await api().post('/api/auth/login').send({ email: { $gt: '' }, password: { $gt: '' } });
    assert.equal(res.status, 400);
  });

  it('returns 404 for unknown routes and missing assets and 400 for invalid ids', async () => {
    const r1 = await api().get('/api/nothing');
    assert.equal(r1.status, 404);
    const asset = await api().get('/vehicles/not-a-real-asset.svg');
    assert.equal(asset.status, 404);
    assert.equal(asset.type, 'application/json');
    const r2 = await api().get('/api/vehicles/not-an-id');
    assert.equal(r2.status, 400);
  });
});
