/**
 * Seeds optional admin access, fleet categories, and demo vehicles.
 *   npm run seed        -> safe to run many times (only inserts what is missing)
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
  { name: 'Electric', description: 'Quiet, zero-tailpipe-emission electric vehicles' },
  { name: 'Motorcycle', description: 'Two-wheelers for quick city rides' },
  { name: 'Van', description: 'Large vehicles for groups and cargo' },
  { name: 'Pickup', description: 'Versatile pickups for work and weekend travel' },
];

const VEHICLES = [
  {
    name: 'Toyota Corolla Altis', brand: 'Toyota', model: 'Corolla Altis', registrationNumber: 'DHA-SD-1001',
    category: 'Sedan', pricePerDay: 58, fuelType: 'petrol', transmission: 'automatic', seatingCapacity: 5, year: 2024,
    location: 'Gulshan, Dhaka', description: 'A refined, comfortable sedan for city commutes and airport trips.',
    features: ['Reverse camera', 'Bluetooth audio', 'Dual-zone climate'], image: '/vehicles/sedan.svg',
  },
  {
    name: 'Honda Civic Turbo', brand: 'Honda', model: 'Civic', registrationNumber: 'DHA-SD-1002',
    category: 'Sedan', pricePerDay: 72, fuelType: 'petrol', transmission: 'automatic', seatingCapacity: 5, year: 2025,
    location: 'Dhanmondi, Dhaka', description: 'Responsive turbo power with a quiet, well-appointed cabin.',
    features: ['Adaptive cruise', 'Apple CarPlay', 'Rear camera'], image: '/vehicles/sedan.svg',
  },
  {
    name: 'Toyota RAV4 Hybrid', brand: 'Toyota', model: 'RAV4', registrationNumber: 'DHA-SU-2001',
    category: 'SUV', pricePerDay: 96, fuelType: 'hybrid', transmission: 'automatic', seatingCapacity: 5, year: 2025,
    location: 'Banani, Dhaka', description: 'Efficient all-weather comfort for family trips beyond the city.',
    features: ['All-wheel drive', 'Adaptive cruise', 'Large luggage area'], image: '/vehicles/suv.svg',
  },
  {
    name: 'Honda CR-V Hybrid', brand: 'Honda', model: 'CR-V', registrationNumber: 'CTG-SU-2002',
    category: 'SUV', pricePerDay: 108, fuelType: 'hybrid', transmission: 'automatic', seatingCapacity: 5, year: 2025,
    location: 'Agrabad, Chattogram', description: 'Spacious hybrid SUV with a smooth ride for longer journeys.',
    features: ['Blind-spot monitor', 'Panoramic roof', 'Wireless charging'], image: '/vehicles/suv.svg',
  },
  {
    name: 'Mitsubishi Pajero Sport', brand: 'Mitsubishi', model: 'Pajero Sport', registrationNumber: 'DHA-SU-2003',
    category: 'SUV', pricePerDay: 124, fuelType: 'diesel', transmission: 'automatic', seatingCapacity: 7, year: 2023,
    location: 'Uttara, Dhaka', description: 'A capable seven-seat SUV suited to road trips and larger groups.',
    features: ['7 seats', 'Four-wheel drive', 'Roof rails'], image: '/vehicles/suv.svg',
  },
  {
    name: 'Hyundai Tucson Hybrid', brand: 'Hyundai', model: 'Tucson', registrationNumber: 'SYL-SU-2004',
    category: 'SUV', pricePerDay: 102, fuelType: 'hybrid', transmission: 'automatic', seatingCapacity: 5, year: 2024,
    location: 'Zindabazar, Sylhet', description: 'Modern styling, practical space, and efficient hybrid driving.',
    features: ['Heated seats', 'Lane keeping assist', 'Smart key'], image: '/vehicles/suv.svg',
  },
  {
    name: 'Suzuki Swift GLX', brand: 'Suzuki', model: 'Swift', registrationNumber: 'DHA-HB-3001',
    category: 'Hatchback', pricePerDay: 36, fuelType: 'petrol', transmission: 'manual', seatingCapacity: 5, year: 2024,
    location: 'Mohammadpur, Dhaka', description: 'Compact, nimble, and easy to park in busy neighbourhoods.',
    features: ['Fuel efficient', 'Parking sensors', 'Bluetooth audio'], image: '/vehicles/sedan.svg',
  },
  {
    name: 'Toyota Prius Prime', brand: 'Toyota', model: 'Prius Prime', registrationNumber: 'DHA-HB-3002',
    category: 'Hatchback', pricePerDay: 78, fuelType: 'hybrid', transmission: 'automatic', seatingCapacity: 5, year: 2025,
    location: 'Bashundhara, Dhaka', description: 'A practical liftback with excellent efficiency for daily travel.',
    features: ['Hybrid drive', 'Adaptive cruise', 'Touchscreen navigation'], image: '/vehicles/sedan.svg',
  },
  {
    name: 'Tesla Model 3 Long Range', brand: 'Tesla', model: 'Model 3', registrationNumber: 'DHA-EL-4001',
    category: 'Electric', pricePerDay: 168, fuelType: 'electric', transmission: 'automatic', seatingCapacity: 5, year: 2025,
    location: 'Gulshan, Dhaka', description: 'Silent electric performance with a minimalist, premium interior.',
    features: ['Long range', 'Glass roof', 'Fast charging'], image: '/vehicles/luxury.svg',
  },
  {
    name: 'BYD Atto 3', brand: 'BYD', model: 'Atto 3', registrationNumber: 'CTG-EL-4002',
    category: 'Electric', pricePerDay: 118, fuelType: 'electric', transmission: 'automatic', seatingCapacity: 5, year: 2025,
    location: 'Khulshi, Chattogram', description: 'A roomy electric crossover for comfortable, low-emission journeys.',
    features: ['360-degree camera', 'Fast charging', 'Driver assistance'], image: '/vehicles/suv.svg',
  },
  {
    name: 'BMW 330e M Sport', brand: 'BMW', model: '330e', registrationNumber: 'DHA-LX-5001',
    category: 'Luxury', pricePerDay: 192, fuelType: 'hybrid', transmission: 'automatic', seatingCapacity: 5, year: 2024,
    location: 'Banani, Dhaka', description: 'Executive comfort and confident handling with plug-in hybrid efficiency.',
    features: ['Leather interior', 'Premium audio', 'Parking assist'], image: '/vehicles/luxury.svg',
  },
  {
    name: 'Mercedes-Benz C-Class', brand: 'Mercedes-Benz', model: 'C-Class', registrationNumber: 'DHA-LX-5002',
    category: 'Luxury', pricePerDay: 215, fuelType: 'petrol', transmission: 'automatic', seatingCapacity: 5, year: 2025,
    location: 'Gulshan, Dhaka', description: 'An elegant, quiet sedan for business travel and special occasions.',
    features: ['Leather seats', 'Panoramic roof', 'Premium sound'], image: '/vehicles/luxury.svg',
  },
  {
    name: 'Toyota HiAce Grand Cabin', brand: 'Toyota', model: 'HiAce', registrationNumber: 'DHA-VN-6001',
    category: 'Van', pricePerDay: 148, fuelType: 'diesel', transmission: 'manual', seatingCapacity: 12, year: 2023,
    location: 'Airport, Dhaka', description: 'Dependable group transport with room for passengers and luggage.',
    features: ['12 seats', 'Rear air conditioning', 'High roof'], image: '/vehicles/van.svg',
  },
  {
    name: 'Ford Transit Custom', brand: 'Ford', model: 'Transit Custom', registrationNumber: 'CTG-VN-6002',
    category: 'Van', pricePerDay: 172, fuelType: 'diesel', transmission: 'automatic', seatingCapacity: 8, year: 2024,
    location: 'Panchlaish, Chattogram', description: 'A flexible people carrier for tours, events, and family travel.',
    features: ['8 seats', 'Rear camera', 'USB charging'], image: '/vehicles/van.svg',
  },
  {
    name: 'Nissan Navara Pro-4X', brand: 'Nissan', model: 'Navara', registrationNumber: 'DHA-PK-7001',
    category: 'Pickup', pricePerDay: 136, fuelType: 'diesel', transmission: 'automatic', seatingCapacity: 5, year: 2024,
    location: 'Uttara, Dhaka', description: 'A durable double-cab pickup with useful cargo capacity.',
    features: ['4x4', 'Tow package', 'Bed liner'], image: '/vehicles/suv.svg', status: 'maintenance',
  },
  {
    name: 'Yamaha FZ-S FI', brand: 'Yamaha', model: 'FZ-S', registrationNumber: 'DHA-MC-8001',
    category: 'Motorcycle', pricePerDay: 24, fuelType: 'petrol', transmission: 'manual', seatingCapacity: 2, year: 2024,
    location: 'Dhanmondi, Dhaka', description: 'A light, efficient motorcycle for quick trips around town.',
    features: ['Fuel injection', 'Disc brakes', 'Helmet included'], image: '/vehicles/motorcycle.svg',
  },
];

async function seed() {
  validateEnv();
  await connectDB(config.mongoUri);

  // Build indexes (unique constraints) before inserting.
  await Promise.all([User.syncIndexes(), Category.syncIndexes(), Vehicle.syncIndexes(), Booking.syncIndexes(), Payment.syncIndexes()]);

  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@rental.com').toLowerCase();
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || '';
    if (adminPassword.length >= 12 && !/replace_with|change_me|placeholder/i.test(adminPassword)) {
      await User.create({
        name: process.env.SEED_ADMIN_NAME || 'System Admin',
        email: adminEmail,
        password: adminPassword,
        role: 'admin',
      });
      console.log('Configured admin account created.');
    } else {
      console.log('Admin account skipped; set a unique SEED_ADMIN_PASSWORD (12+ characters) to create one.');
    }
  } else {
    console.log('Configured admin account already exists; no changes made.');
  }

  const categoryIds = {};
  for (const cat of CATEGORIES) {
    const now = new Date();
    const doc = await Category.findOneAndUpdate(
      { name: cat.name },
      { $setOnInsert: { ...cat, createdAt: now, updatedAt: now } },
      { upsert: true, new: true, collation: { locale: 'en', strength: 2 }, timestamps: false }
    );
    categoryIds[cat.name] = doc._id;
  }
  console.log(`Categories ready: ${CATEGORIES.length}`);

  let created = 0;
  for (const v of VEHICLES) {
    const now = new Date();
    const result = await Vehicle.updateOne(
      { registrationNumber: v.registrationNumber },
      { $setOnInsert: { ...v, category: categoryIds[v.category], createdAt: now, updatedAt: now } },
      { upsert: true, setDefaultsOnInsert: true, timestamps: false }
    );
    if (result.upsertedCount) created += 1;
  }
  console.log(`Fleet records checked: ${VEHICLES.length}; inserted during this run: ${created}.`);

  await disconnectDB();
  console.log('Seeding finished');
}

seed().catch(async (error) => {
  console.error('Seeding failed:', error.message);
  try {
    await disconnectDB();
  } catch (disconnectError) {
    console.error(`Database cleanup failed: ${disconnectError.message}`);
  }
  process.exit(1);
});
