# Vehicle Rental Management System

A full-stack vehicle rental platform, built mainly as a backend project. It has a REST API (Node.js, Express, MongoDB/Mongoose) with JWT authentication, role-based access, request validation and a booking engine that prevents double bookings. It also includes a small React frontend and a complete Postman collection.

> **Payments are simulated.** This academic project does not process real card or mobile-banking payments. A payment is recorded as `pending` with a generated transaction id, and an administrator marks it `paid`, `failed` or `refunded`.

---

## Table of contents

1. [Main features](#1-main-features)
2. [Technologies](#2-technologies)
3. [Architecture](#3-architecture)
4. [Folder structure](#4-folder-structure)
5. [Installation](#5-installation)
6. [Environment variables](#6-environment-variables)
7. [MongoDB configuration (and the replica set)](#7-mongodb-configuration)
8. [Running the backend](#8-running-the-backend)
9. [Running the frontend](#9-running-the-frontend)
10. [Database models](#10-database-models)
11. [Authentication and roles](#11-authentication-and-roles)
12. [Business rules](#12-business-rules)
13. [API reference](#13-api-reference)
14. [Postman collection](#14-postman-collection)
15. [Testing](#15-testing)
16. [Security measures](#16-security-measures)
17. [Troubleshooting](#17-troubleshooting)

---

## 1. Main features

**Customers** can:
- register and log in
- browse, search and filter vehicles
- view vehicle details and the dates already booked
- book a vehicle for a date range, with a live availability check and price quote
- view their booking history and cancel eligible bookings
- submit a simulated payment and view their payment history
- update their profile and change their password

**Administrators** can:
- create, update and delete vehicles and categories
- view, edit and delete customers
- view all bookings and move them through the workflow (confirm, start, complete, cancel)
- view all payments and mark them paid, failed or refunded
- see dashboard statistics calculated from live data

## 2. Technologies

| Layer | Technology |
|---|---|
| Backend | Node.js, Express 4, MongoDB, Mongoose 8, dotenv, bcryptjs, jsonwebtoken, cors, express-validator, morgan, helmet, express-rate-limit, express-mongo-sanitize |
| Frontend | React 19, Vite, Tailwind CSS 4, Axios, React Router DOM 7, React Toastify |
| Tooling | Nodemon, Postman / Newman, Node's built-in test runner, supertest, mongodb-memory-server, Git |

## 3. Architecture

The backend uses a modular **MVC** layout:

```
HTTP request
   │
   ▼
routes/            URL + HTTP method -> middleware chain -> controller
   │
   ├─ middleware/  protect (JWT) -> authorize(role) -> validators -> validate
   │
   ▼
controllers/       read the request, call models/services, send { success, message, data }
   │
   ├─ services/    bookingService: availability checks + concurrency control
   ├─ utils/       calculateRentalPrice, generateToken, dates, ApiError, ...
   ▼
models/            Mongoose schemas (validation, indexes, references)
   │
   ▼
MongoDB
```

Errors from anywhere (thrown `ApiError`, Mongoose validation, duplicate keys, invalid ids, bad JSON) are caught by `middleware/errorMiddleware.js` and returned as `{ success: false, message }` with the right HTTP status.

## 4. Folder structure

```
.
├── .gitignore
├── README.md
├── TEST_PLAN.md
├── server.js                  unified API + built frontend entry point
├── nodemon.json               watches backend only; ignores frontend build output
├── postman/
│   └── Vehicle_Rental_Management_API.postman_collection.json
├── backend/
│   ├── .env.example              copy to .env
│   ├── package.json
│   ├── server.js                 validates env, connects DB, starts HTTP server
│   ├── app.js                    Express app (security middleware + routes)
│   ├── config/
│   │   ├── env.js                loads and validates environment variables
│   │   └── db.js                 MongoDB connection + transaction-support detection
│   ├── constants/enums.js        roles, statuses, allowed status transitions
│   ├── controllers/              auth, vehicle, category, customer, booking, payment, dashboard
│   ├── middleware/
│   │   ├── authMiddleware.js     protect: verifies the JWT and loads req.user
│   │   ├── roleMiddleware.js     authorize('admin'), authorize('customer')
│   │   ├── validateMiddleware.js turns express-validator results into a 400
│   │   ├── errorMiddleware.js    notFound + central errorHandler
│   │   └── rateLimiter.js        auth limiter + general API limiter
│   ├── models/                   User, Vehicle, Category, Booking, Payment
│   ├── routes/                   one router per resource
│   ├── services/bookingService.js  overlap detection + double-booking protection
│   ├── utils/
│   │   ├── calculateRentalPrice.js
│   │   ├── generateToken.js
│   │   ├── generateTransactionId.js
│   │   ├── dates.js              date-only (UTC) helpers
│   │   ├── ApiError.js, asyncHandler.js, apiResponse.js, queryHelpers.js
│   ├── validators/               express-validator rule sets per resource
│   ├── scripts/seed.js           admin + categories + sample vehicles
│   └── tests/                    automated API tests (in-memory MongoDB)
└── frontend/
    ├── .env.example              optional API base URL override
    ├── index.html, vite.config.js, package.json
    └── src/
        ├── api/axios.js          one Axios instance (base URL + JWT interceptor)
        ├── api/services.js       one function per API endpoint
        ├── context/AuthContext.jsx
        ├── components/           Navbar, ProtectedRoute, VehicleCard, Modal, FormField, ...
        ├── pages/                Login, Register, Home, VehicleDetails, BookingForm,
        │                         MyBookings, PaymentHistory, Profile, NotFound
        └── pages/admin/          Dashboard, ManageVehicles, ManageBookings,
                                  ManagePayments, ManageCategories, ManageCustomers
```

## 5. Installation

**Prerequisites**
- Node.js **20.19+ or 22.12+** (Vite needs this; the backend needs 20.10+)
- MongoDB **6.0+** (Community Server, Docker or MongoDB Atlas)
- Git, and Postman (optional)

```bash
git clone <your-repo-url> vehicle-rental
cd vehicle-rental

# Backend
cd backend
npm install
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env

# Frontend
cd ../frontend
npm install
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
```

## 6. Environment variables

`backend/.env` (never commit it; `.gitignore` already excludes `.env`):

```env
PORT=3000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/vehicle_rental
JWT_SECRET=your_super_secret_key_change_me
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
AUTH_RATE_LIMIT_MAX=20
```

| Variable | Required | Description |
|---|---|---|
| `PORT` | no (3000) | HTTP port |
| `NODE_ENV` | no (development) | `development`, `production` or `test` |
| `MONGO_URI` | **yes** | MongoDB connection string |
| `JWT_SECRET` | **yes** | Secret used to sign tokens. At least 16 characters; in production at least 32 and not the example value |
| `JWT_EXPIRES_IN` | no (7d) | Token lifetime |
| `CLIENT_URL` | no | Allowed CORS origin(s), separated by commas |
| `AUTH_RATE_LIMIT_MAX` | no (20) | Login/register attempts allowed per IP every 15 minutes |

Generate a strong secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

`config/env.js` checks these values at startup. If anything is missing or invalid, the server prints what is wrong and exits.

`frontend/.env`:

```env
VITE_API_URL=/api
```

## 7. MongoDB configuration

### Option A: standalone MongoDB (simplest)

Install MongoDB Community Server and start it. It listens on `mongodb://127.0.0.1:27017` by default.

```env
MONGO_URI=mongodb://127.0.0.1:27017/vehicle_rental
```

### Option B: single-node replica set (recommended, enables transactions)

**Why it matters:** MongoDB only supports **multi-document transactions** on a replica set or sharded cluster. A standalone server rejects them. The API detects which kind of server it is connected to when it starts:

```
MongoDB transactions: enabled (replica set detected)
```
or
```
MongoDB transactions: unavailable (standalone server) - using vehicle lock fallback for bookings
```

Both modes stop double bookings (see [Concurrency](#concurrency-preventing-double-booking)). A replica set lets the booking engine use real transactions. MongoDB Atlas clusters are always replica sets.

**Docker (quickest):**

```bash
docker run -d --name mongo-rs -p 27017:27017 mongo:7 --replSet rs0 --bind_ip_all
docker exec -it mongo-rs mongosh --eval "rs.initiate({_id:'rs0',members:[{_id:0,host:'127.0.0.1:27017'}]})"
```

**Local mongod:**

```bash
# 1. Start mongod with a replica set name (create the data folder first)
mongod --replSet rs0 --dbpath ./data/db --port 27017

# 2. In another terminal, initialise it once
mongosh --eval "rs.initiate({_id:'rs0',members:[{_id:0,host:'127.0.0.1:27017'}]})"
```

On Windows with MongoDB installed as a service, add this to `C:\Program Files\MongoDB\Server\<version>\bin\mongod.cfg`, restart the "MongoDB" service, and then run `rs.initiate()` as shown above:

```yaml
replication:
  replSetName: rs0
```

Then use:

```env
MONGO_URI=mongodb://127.0.0.1:27017/vehicle_rental?replicaSet=rs0
```

**MongoDB Atlas:**

```env
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/vehicle_rental?retryWrites=true&w=majority
```

## 8. Running the application

```bash
npm --prefix frontend run build
npx nodemon server.js
```

Run the command from the repository root. The unified server serves the API and `frontend/dist` on port 3000. `backend/server.js` uses the same port configuration and app. The root `nodemon.json` ignores `frontend/dist` so rebuilding the frontend does not trigger a restart loop.

The API runs at `http://localhost:3000/api`. Check that it is up:

```bash
curl http://localhost:3000/api/health
```

Other scripts:

| Command | What it does |
|---|---|
| `npm run seed` | Inserts only what is missing (categories, vehicles, and an admin only when `SEED_ADMIN_PASSWORD` is set) |
| `npm run seed:reset` | **Deletes all data**, then seeds again |
| `npm test` | Runs the automated API tests on a temporary in-memory MongoDB |

To create an admin while seeding, set `SEED_ADMIN_PASSWORD` to a strong value of at least 16 characters and optionally set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_NAME`. The seed script does not use a built-in password.

## 9. Running the frontend

```bash
cd frontend
npm run dev       # http://localhost:5173
npm run build     # production build in frontend/dist
npm run preview   # serve the production build
```

Start the backend first. Log in as the admin to reach `/admin`, or register a new customer account.

Frontend routes:

| Path | Who | Page |
|---|---|---|
| `/login`, `/register` | public | Login, Registration |
| `/` | public | Vehicle listing with search and filters |
| `/vehicles/:id` | public | Vehicle details |
| `/book/:vehicleId` | customer | Booking form (live availability + price) |
| `/my-bookings` | customer | Booking history, pay, cancel |
| `/payments` | customer | Payment history |
| `/profile` | logged in | Profile and password change |
| `/admin` | admin | Dashboard |
| `/admin/vehicles`, `/admin/bookings`, `/admin/payments`, `/admin/categories`, `/admin/customers` | admin | Management pages |

## 10. Database models

All models have `createdAt` and `updatedAt` timestamps.

**User**: `name`, `email` (unique, lowercase), `password` (bcrypt hash, `select: false`, removed from every JSON response), `phone`, `address`, `role` (`admin` | `customer`, default `customer`).

**Category**: `name` (unique, case-insensitive through a collation index), `description`.

**Vehicle**: `name`, `brand`, `model`, `registrationNumber` (unique, stored in upper case), `category` (reference to Category), `description`, `image` (URL), `pricePerDay`, `fuelType` (`petrol` | `diesel` | `electric` | `hybrid`), `transmission` (`manual` | `automatic`), `seatingCapacity`, `year`, `status` (`available` | `rented` | `maintenance`). There are two hidden internal fields used for concurrency control: `bookingVersion` and `bookingLockUntil`. Indexes cover category, status + price, and the filter fields.

**Booking**: `user` (reference to User), `vehicle` (reference to Vehicle), `startDate`, `endDate`, `totalDays`, `pricePerDay` (a **copy** of the price at booking time), `totalPrice`, `status` (`pending` | `confirmed` | `active` | `completed` | `cancelled`), `pickupLocation`, `returnLocation`, `note`, `cancelledAt`, `cancellationReason`. The compound index `{ vehicle, status, startDate, endDate }` supports the overlap query.

**Payment**: `booking` (reference to Booking, **unique**: one payment per booking), `user` (reference to User), `amount`, `paymentMethod` (`cash` | `card` | `mobile_banking`), `transactionId` (unique, e.g. `TXN-M5X2K9QA-3F9A1C7B`), `status` (`pending` | `paid` | `failed` | `refunded`), `paidAt`, `refundedAt`.

## 11. Authentication and roles

1. `POST /api/auth/register` or `POST /api/auth/login` returns `data.token`.
2. Send the token on protected requests:
   ```
   Authorization: Bearer <token>
   ```
3. `protect` checks the token, loads the user from the database and rejects missing or expired tokens with **401**. The role is always read from the database, never from the token.
4. `authorize('admin')` rejects users without the required role with **403**.

Public registration **always** creates a `customer`. Admin accounts are created by the seed script.

| Capability | Customer | Admin |
|---|:-:|:-:|
| Browse/search vehicles and categories | ✔ | ✔ |
| Create / update / delete vehicles and categories | | ✔ |
| Create bookings | ✔ | |
| View own bookings, cancel own eligible bookings | ✔ | ✔ |
| View all bookings, change booking status | | ✔ |
| Create a payment for own booking | ✔ | ✔ |
| View own payments | ✔ | ✔ |
| View all payments, mark paid/failed/refunded | | ✔ |
| View/update own profile (role cannot change) | ✔ | ✔ |
| List / view / edit / delete any customer | | ✔ |
| Dashboard statistics | | ✔ |

## 12. Business rules

### Rental pricing: per calendar day

`utils/calculateRentalPrice.js` implements `calculateRentalPrice(startDate, endDate, pricePerDay)`:

- Dates are **calendar days** (`YYYY-MM-DD`). They are stored as midnight UTC, so a date means the same day in every time zone.
- `startDate` is the pickup day. `endDate` is the return day and **is not charged**.
- `totalDays = endDate - startDate` in days, with a minimum of 1 (same-day return is not allowed).
- `totalPrice = totalDays × pricePerDay`, rounded to 2 decimals.
- Example: 2025-03-10 → 2025-03-13 is 3 days. At $45/day that is $135.

The price always comes from the **stored vehicle**. Any `totalPrice`, `pricePerDay`, `status` or `user` sent by the client is ignored. The booking keeps its own `pricePerDay`, so changing a vehicle's price later does not change existing bookings.

### Booking validation

- `vehicle` must be a valid id of an existing vehicle that is not under maintenance.
- `startDate` must be before `endDate`, and neither can be in the past (compared to today, UTC).
- A rental can last at most 60 days and can be booked at most 365 days in advance.

### Availability and overlap

A booking request conflicts with any **pending, confirmed or active** booking of the same vehicle when:

```
existing.startDate < requested.endDate AND existing.endDate > requested.startDate
```

Back-to-back rentals are allowed: a new rental may start on the day the previous one is returned. Availability is **calculated from bookings**, not from `vehicle.status`.

> **Design decision: `pending` bookings also block the dates.** If only confirmed/active bookings blocked them, two customers could both get pending bookings for the same days and the admin would have to reject one. Holding the dates from the moment of booking is how most rental systems work. A cancelled booking releases its dates immediately.

### Concurrency: preventing double booking

The "check for overlap, then insert" steps must not interleave when two customers book the same vehicle at the same moment. `services/bookingService.js` handles this in two ways:

1. **Replica set → MongoDB transaction.** The transaction's first write increments `vehicle.bookingVersion`. Two concurrent transactions for the same vehicle therefore write the same document, and MongoDB raises a **WriteConflict** for one of them. `session.withTransaction()` retries that one automatically. On the retry it sees the booking that was just committed and returns **409**.
2. **Standalone server → atomic vehicle lock.** A short-lived lock (`bookingLockUntil`, which expires after 10 s in case of a crash) is taken with an atomic `findOneAndUpdate`. Only one request can hold it, so the check and the insert cannot interleave. Other requests wait briefly and then see the conflict.

Both paths are covered by automated tests that send 8–10 parallel booking requests for the same dates. In both cases exactly one succeeds and the rest get **409**.

Other race-safe operations:
- Status changes on bookings and payments use **conditional updates** (`findOneAndUpdate({ _id, status: <expected> })`), so the same payment cannot be marked paid twice.
- One payment per booking is enforced by a **unique index**.

### Booking status workflow

```
pending ──► confirmed ──► active ──► completed
   │            │
   └────────────┴──► cancelled
```

- Only an admin changes the status (`PUT /bookings/:id/status`). Any other transition returns **400**.
- `active` sets the vehicle to `rented`. `completed` (or cancelling) sets it back to `available`. A vehicle under maintenance is never changed automatically.
- Cancelling (`PUT /bookings/:id/cancel`): the owner or an admin can cancel a `pending` or `confirmed` booking. Customers must cancel **before the start date**. On cancellation a `paid` payment becomes `refunded` and a `pending` payment becomes `failed`.

### Payments (simulated)

- `POST /payments` creates a `pending` payment for the booking, with `amount = booking.totalPrice` and a generated `transactionId`. Cancelled bookings cannot be paid.
- A second payment for the same booking returns **409**. A `failed` payment can be resubmitted, which resets it to `pending` with a new transaction id.
- Admin-only transitions: `pending → paid | failed` and `paid → refunded`.
- Revenue counts only `paid` payments.

### Deletion rules

- A **category** cannot be deleted while vehicles use it (409).
- A **vehicle** cannot be deleted while it has an active rental or an upcoming pending/confirmed booking (409).
- A **customer** cannot be deleted while they have pending, confirmed or active bookings (409).

## 13. API reference

Base URL: `http://localhost:3000/api`

**Response format**

```json
{ "success": true, "message": "Booking created successfully", "data": { } }
{ "success": true, "message": "Vehicles fetched successfully", "data": [ ], "pagination": { "page": 1, "limit": 12, "total": 8, "pages": 1 } }
{ "success": false, "message": "Vehicle is not available for these dates" }
{ "success": false, "message": "Start date is required", "errors": [ { "field": "startDate", "message": "Start date is required" } ] }
```

**Status codes**: 200 OK · 201 Created · 400 validation or rule violation · 401 missing/invalid token or wrong credentials · 403 wrong role or not the owner · 404 not found · 409 conflict (duplicate, overlap, resource in use) · 429 too many requests · 500 server error.

### Auth

| Method | Endpoint | Access | Body |
|---|---|---|---|
| POST | `/auth/register` | public | `name, email, password, phone?, address?` |
| POST | `/auth/login` | public | `email, password` |
| GET | `/auth/me` | logged in | none |
| PUT | `/auth/change-password` | logged in | `currentPassword, newPassword` (returns a new token) |

### Vehicles

| Method | Endpoint | Access | Notes |
|---|---|---|---|
| GET | `/vehicles` | public | Query: `search`, `category`, `fuelType`, `transmission`, `status`, `minPrice`, `maxPrice`, `seatingCapacity` (exact), `minSeats`, `available=true`, `startDate`+`endDate`, `page`, `limit` (max 100), `sort` (`pricePerDay`, `-pricePerDay`, `name`, `brand`, `year`, `seatingCapacity`, `createdAt`; comma-separated) |
| GET | `/vehicles/:id` | public | Includes `bookedRanges` (dates only) |
| POST | `/vehicles` | admin | `name, brand, model, registrationNumber, category, pricePerDay, fuelType, transmission, seatingCapacity, year, description?, image?, status?` |
| PUT | `/vehicles/:id` | admin | any of the fields above |
| DELETE | `/vehicles/:id` | admin | 409 if it has active/upcoming bookings |

`available=true` returns vehicles whose status is `available`. `startDate` and `endDate` hide vehicles with an overlapping booking and vehicles under maintenance.

Example: `GET /vehicles?search=toyota&fuelType=hybrid&minPrice=50&maxPrice=100&startDate=2025-03-10&endDate=2025-03-13&sort=pricePerDay&page=1&limit=10`

### Categories

| Method | Endpoint | Access | Body |
|---|---|---|---|
| GET | `/categories` | public | Each category includes `vehicleCount` |
| GET | `/categories/:id` | public | |
| POST | `/categories` | admin | `name, description?` |
| PUT | `/categories/:id` | admin | `name?, description?` |
| DELETE | `/categories/:id` | admin | 409 if assigned to vehicles |

### Customers

| Method | Endpoint | Access | Notes |
|---|---|---|---|
| GET | `/customers` | admin | `search`, `page`, `limit` |
| GET | `/customers/:id` | admin or self | includes `bookingCount` |
| PUT | `/customers/:id` | admin or self | `name?, email?, phone?, address?` (`role` and `password` are ignored) |
| DELETE | `/customers/:id` | admin | 409 if the customer has open bookings |

### Bookings

| Method | Endpoint | Access | Notes |
|---|---|---|---|
| POST | `/bookings` | customer | `vehicle, startDate, endDate, pickupLocation, returnLocation, note?` |
| GET | `/bookings` | admin | `status`, `vehicle`, `user`, `page`, `limit` |
| GET | `/bookings/my-bookings` | logged in | own bookings with a `payment` summary; `status` filter |
| GET | `/bookings/check-availability` | logged in | `vehicleId, startDate, endDate` → `{ available, totalDays, pricePerDay, totalPrice, conflicts }` |
| GET | `/bookings/:id` | owner or admin | includes `payment` |
| PUT | `/bookings/:id/cancel` | owner or admin | `reason?` |
| PUT | `/bookings/:id/status` | admin | `status, reason?` |

Example request:

```json
POST /api/bookings
Authorization: Bearer <customer token>

{
  "vehicle": "665f1c2a9b1e8a0012ab0003",
  "startDate": "2025-03-10",
  "endDate": "2025-03-13",
  "pickupLocation": "Airport Terminal 1",
  "returnLocation": "City Center Office",
  "note": "Child seat please"
}
```

```json
201 Created
{
  "success": true,
  "message": "Booking created successfully",
  "data": {
    "_id": "665f1c2a9b1e8a0012ab0004",
    "user": { "_id": "...", "name": "Jane Customer", "email": "jane@example.com", "phone": "" },
    "vehicle": { "_id": "...", "name": "Toyota Corolla 2023", "registrationNumber": "DHA-1001", "pricePerDay": 45 },
    "startDate": "2025-03-10T00:00:00.000Z",
    "endDate": "2025-03-13T00:00:00.000Z",
    "totalDays": 3,
    "pricePerDay": 45,
    "totalPrice": 135,
    "status": "pending",
    "pickupLocation": "Airport Terminal 1",
    "returnLocation": "City Center Office",
    "note": "Child seat please"
  }
}
```

### Payments

| Method | Endpoint | Access | Notes |
|---|---|---|---|
| POST | `/payments` | booking owner or admin | `booking, paymentMethod` (`cash`/`card`/`mobile_banking`) |
| GET | `/payments` | admin | `status`, `paymentMethod`, `page`, `limit` |
| GET | `/payments/my-payments` | logged in | |
| GET | `/payments/:id` | owner or admin | |
| PUT | `/payments/:id/status` | admin | `status`: `paid`, `failed`, `refunded` |

### Dashboard

| Method | Endpoint | Access |
|---|---|---|
| GET | `/dashboard/stats` | admin |

Returns `vehicles { total, available, rented, maintenance }`, `customers { total }`, `bookings { total, pending, confirmed, active, completed, cancelled }`, `revenue { total, paidPayments }`, `recentBookings` (last 5) and `mostRentedVehicles` (top 5 by confirmed/active/completed bookings).

### Health

`GET /health` (public): API status and database connection state.

## 14. Postman collection

File: `postman/Vehicle_Rental_Management_API.postman_collection.json`

**Import:** Postman → **Import** → choose the file (or drag it in). The collection **Vehicle Rental Management API** appears with these folders: Authentication, Categories, Vehicles, Customers, Bookings, Payments, Dashboard.

**Collection variables** (Collection → *Variables* tab):

| Variable | Default | Set by |
|---|---|---|
| `baseUrl` | `http://localhost:3000/api` | you |
| `adminEmail` / `adminPassword` | `admin@rental.com` / `Admin@123` | you (must match the seeded admin) |
| `token`, `adminToken`, `customerToken`, `otherCustomerToken` | empty | login/register test scripts |
| `customerId`, `categoryId`, `vehicleId`, `bookingId`, `secondBookingId`, `paymentId` | empty | test scripts |
| `bookingStartDate`, `overlapStartDate`, ... | computed | collection pre-request script (dates relative to today) |

**Run order:** the folders are already in the right order. Start the backend, run `npm run seed`, then either:
- Postman: **Run collection** (Collection Runner) → Run, or
- CLI: `npx newman run postman/Vehicle_Rental_Management_API.postman_collection.json`

Each request has a description, its authorization requirement (Bearer token via `{{adminToken}}` / `{{customerToken}}`), an example body and a saved **example response**. Test scripts check:
- status codes and the `success` field on every request
- token extraction after login/register
- the server-calculated booking price (the request body sends a fake `totalPrice` and `status`, and the test checks they were ignored)
- validation failures (400 with an `errors` array)
- **duplicate booking rejection** (overlapping dates → 409)
- unauthorized (401) and forbidden (403) access, including another customer's booking
- duplicate payment prevention and the admin-only payment status rules

The collection creates fresh data on every run (a unique email, a new vehicle and so on), so you can run it many times against the same database. The delete requests remove throwaway records that their pre-request scripts create.

## 15. Testing

See **[TEST_PLAN.md](TEST_PLAN.md)** for the full test plan.

**Automated backend tests**

```bash
cd backend
npm test
```

These start a temporary **in-memory MongoDB** (`mongodb-memory-server`; the binary is downloaded on the first run, about 100 MB). Your real database is never touched. There are two suites:
- `tests/api.test.js`: the full workflow on a **replica set** (transaction path)
- `tests/concurrency-standalone.test.js`: double-booking protection on a **standalone** server (lock fallback path)

**Manual testing:** follow the Postman collection in order, or the frontend walkthrough in TEST_PLAN.md.

## 16. Security measures

| Measure | Where |
|---|---|
| Password hashing (bcrypt, 10 salt rounds) | `models/User.js` pre-save hook |
| JWT authentication (role re-read from DB on each request) | `middleware/authMiddleware.js` |
| Role-based access control | `middleware/roleMiddleware.js` |
| Ownership checks on bookings, payments and profiles | booking/payment/customer controllers |
| Request validation and type coercion | `validators/*` + `validateMiddleware.js` |
| NoSQL injection protection (`$`/`.` keys stripped) | `express-mongo-sanitize` in `app.js`; regex input escaped |
| Secure HTTP headers | `helmet` |
| CORS limited to `CLIENT_URL` | `app.js` |
| Rate limiting (auth: 20 / 15 min per IP; API: 1000 / 15 min) | `middleware/rateLimiter.js` |
| Body size limit (100 kb) | `app.js` |
| Environment validation at startup | `config/env.js` |
| Central error handling (no stack traces in production) | `middleware/errorMiddleware.js` |
| Server-side prices, statuses and user ids (client values ignored) | booking/payment controllers |
| Password hash never serialised | `select: false` + `toJSON` transform |

## 17. Troubleshooting

| Problem | Fix |
|---|---|
| `Invalid environment configuration` | Create `backend/.env` from `.env.example` and set `MONGO_URI` and `JWT_SECRET` |
| `Could not connect to MongoDB` | Start MongoDB and check `MONGO_URI`. When using `?replicaSet=rs0`, make sure you ran `rs.initiate()` |
| Connection hangs with `replicaSet=rs0` | The replica set host must be reachable as written in `rs.initiate` (use `127.0.0.1:27017`) |
| Frontend shows "Cannot reach the server" | Start the backend and check `VITE_API_URL` in `frontend/.env` (restart `npm run dev` after editing it) |
| CORS error in the browser | Add the frontend origin to `CLIENT_URL` in `backend/.env` |
| `429 Too many requests` on login | Wait 15 minutes or raise `AUTH_RATE_LIMIT_MAX` during development |
| Postman "Login (Admin)" returns 401 | Run `npm run seed`, and check `adminEmail`/`adminPassword` in the collection variables |
| Booking returns 400 for today's date in the evening | Dates are compared in UTC. Pick the next day |
