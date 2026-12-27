/**
 * Seeds default categories and vehicles, and optionally an explicitly configured admin.
 *   npm run seed        -> safe to run many times (only inserts what is missing)
 *   npm run seed:reset  -> DELETES all data first, then seeds
 */
const { config, validateEnv } = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Category = require('../models/Category');
const Vehicle = require('../models/Vehicle');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');

const CATEGORIES = [
  { name: 'Sedan', description: 'Comfortable four-door cars for everyday travel' },
  { name: 'SUV', description: 'Spacious sport utility vehicles for families and trips' },
  { name: 'Hatchback', description: 'Compact, fuel-efficient city cars' },
  { name: 'Luxury', description: 'Premium vehicles for special occasions' },
  { name: 'Motorcycle', description: 'Two-wheelers for quick city rides' },
  { name: 'Van', description: 'Large vehicles for groups and cargo' },
];

const VEHICLES = [
  { name: 'Toyota Corolla 2023', brand: 'Toyota', model: 'Corolla', registrationNumber: 'DHA-1001', category: 'Sedan', pricePerDay: 45, fuelType: 'petrol', transmission: 'automatic', seatingCapacity: 5, year: 2023, description: 'Reliable sedan with great fuel economy.' },
  { name: 'Honda Civic 2022', brand: 'Honda', model: 'Civic', registrationNumber: 'DHA-1002', category: 'Sedan', pricePerDay: 50, fuelType: 'petrol', transmission: 'manual', seatingCapacity: 5, year: 2022, description: 'Sporty and comfortable compact sedan.' },
  { name: 'Toyota RAV4 Hybrid', brand: 'Toyota', model: 'RAV4', registrationNumber: 'DHA-2001', category: 'SUV', pricePerDay: 80, fuelType: 'hybrid', transmission: 'automatic', seatingCapacity: 5, year: 2024, description: 'Efficient hybrid SUV for long trips.' },
  { name: 'Mitsubishi Pajero', brand: 'Mitsubishi', model: 'Pajero', registrationNumber: 'DHA-2002', category: 'SUV', pricePerDay: 90, fuelType: 'diesel', transmission: 'automatic', seatingCapacity: 7, year: 2021, description: 'Rugged seven-seater SUV.' },
  { name: 'Suzuki Swift', brand: 'Suzuki', model: 'Swift', registrationNumber: 'DHA-3001', category: 'Hatchback', pricePerDay: 30, fuelType: 'petrol', transmission: 'manual', seatingCapacity: 5, year: 2022, description: 'Easy to park city hatchback.' },
  { name: 'Tesla Model 3', brand: 'Tesla', model: 'Model 3', registrationNumber: 'DHA-4001', category: 'Luxury', pricePerDay: 150, fuelType: 'electric', transmission: 'automatic', seatingCapacity: 5, year: 2024, description: 'Fully electric premium sedan.' },
  { name: 'Yamaha FZ', brand: 'Yamaha', model: 'FZ-S', registrationNumber: 'DHA-5001', category: 'Motorcycle', pricePerDay: 15, fuelType: 'petrol', transmission: 'manual', seatingCapacity: 2, year: 2023, description: 'Light and agile motorcycle.' },
  { name: 'Toyota HiAce', brand: 'Toyota', model: 'HiAce', registrationNumber: 'DHA-6001', category: 'Van', pricePerDay: 110, fuelType: 'diesel', transmission: 'manual', seatingCapacity: 12, year: 2020, description: 'Twelve-seat van for group travel.', status: 'maintenance' },
];

async function seed() {
  validateEnv();
  await connectDB(config.mongoUri);

  if (process.argv.includes('--reset')) {
    await Promise.all([Payment.deleteMany({}), Booking.deleteMany({}), Vehicle.deleteMany({}), Category.deleteMany({}), User.deleteMany({})]);
    console.log('All collections cleared');
  }

  // Build indexes (unique constraints) before inserting.
  await Promise.all([User.syncIndexes(), Category.syncIndexes(), Vehicle.syncIndexes(), Booking.syncIndexes(), Payment.syncIndexes()]);

  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (adminPassword) {
    if (adminPassword.length < 16) {
      throw new Error('SEED_ADMIN_PASSWORD must be at least 16 characters');
    }

    const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@rental.com').toLowerCase();
    const admin = await User.findOne({ email: adminEmail });
    if (!admin) {
      await User.create({
        name: process.env.SEED_ADMIN_NAME || 'System Admin',
        email: adminEmail,
        password: adminPassword,
        role: 'admin',
      });
      console.log(`Admin created: ${adminEmail}`);
    } else {
      console.log(`Admin already exists: ${adminEmail}`);
    }
  } else {
    console.log('Admin account skipped; set SEED_ADMIN_PASSWORD to create one');
  }

  const categoryIds = {};
  for (const cat of CATEGORIES) {
    const doc = await Category.findOneAndUpdate(
      { name: cat.name },
      { $setOnInsert: cat },
      { upsert: true, new: true, collation: { locale: 'en', strength: 2 } }
    );
    categoryIds[cat.name] = doc._id;
  }
  console.log(`Categories ready: ${CATEGORIES.length}`);

  let created = 0;
  for (const v of VEHICLES) {
    const exists = await Vehicle.exists({ registrationNumber: v.registrationNumber });
    if (!exists) {
      await Vehicle.create({ ...v, category: categoryIds[v.category] });
      created += 1;
    }
  }
  console.log(`Vehicles created: ${created} (skipped ${VEHICLES.length - created} existing)`);

  await disconnectDB();
  console.log('Seeding finished');
}

seed().catch(async (error) => {
  console.error('Seeding failed:', error.message);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
