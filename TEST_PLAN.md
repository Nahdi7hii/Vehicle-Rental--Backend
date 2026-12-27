# Test Plan: Vehicle Rental Management System

This plan covers the most important backend behaviour. Each scenario is checked in up to three ways:

- **Auto**: automated test in `backend/tests/` (`npm test`, in-memory MongoDB)
- **PM**: request in the Postman collection (with test scripts)
- **UI**: manual check in the React frontend

## 1. Setup

```bash
# Automated tests (no MongoDB install needed)
cd backend && npm test

# Manual / Postman testing (unified server; run from repository root)
npm run seed       # optional, non-destructive demo fleet
npx nodemon server.js
# In a second terminal:
npx newman run postman/Vehicle_Rental_Management_API.postman_collection.json -e postman/local.postman_environment.json
```

The seed script does not use a built-in administrator password. To create an admin, set a unique `SEED_ADMIN_PASSWORD` of at least 12 characters for the seed process and optionally set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_NAME`. Otherwise, use an administrator account provisioned through your normal account-management process.

## 2. Test scenarios

| # | Scenario | Steps | Expected result | Covered by |
|---|---|---|---|---|
| 1 | Register a customer | `POST /auth/register` with valid data plus `"role":"admin"` | 201; `role` is `customer`; token returned; no `password` field | Auto, PM, UI |
| 1a | Register with invalid data | name `A`, email `nope`, password `1` | 400 with an `errors` array naming every bad field | Auto, PM, UI |
| 1b | Register a duplicate email | same email twice | 409 `An account with this email already exists` | Auto, PM |
| 2 | Log in as a customer | `POST /auth/login` | 200 with token; Postman saves `customerToken` | Auto, PM, UI |
| 2a | Wrong password | wrong password | 401 `Invalid email or password` | Auto, PM |
| 3 | Log in as admin | seeded admin credentials | 200; `role` is `admin`; Postman saves `adminToken` | Auto, PM, UI |
| 4 | Create a category | `POST /categories` as admin | 201; a case-insensitive duplicate (`suv` vs `SUV`) returns 409 | Auto, PM, UI |
| 5 | Create a vehicle as admin | `POST /vehicles` | 201; registration number upper-cased; internal fields hidden | Auto, PM, UI |
| 5a | Invalid vehicle | missing fields, `fuelType: steam` | 400 | Auto, PM |
| 6 | Get available vehicles | `GET /vehicles?available=true`, then search/filter/sort combinations | 200; only matching vehicles; `pagination` present | Auto, PM, UI |
| 7 | Create a booking | `POST /bookings` as customer for future dates, with a fake `totalPrice: 1` and `status: completed` in the body | 201; `status` is `pending`; `totalDays`/`totalPrice` calculated by the server from the vehicle price | Auto, PM, UI |
| 8 | Book overlapping dates | another booking that overlaps #7 | **409** `Vehicle is not available for these dates` | Auto, PM, UI (button disabled + message) |
| 9 | Book non-overlapping dates | a booking starting on the return day of #7 | 201 (back-to-back allowed) | Auto, PM |
| 9a | Past or reversed dates | start in the past; end before start | 400 | Auto, PM, UI |
| 9b | Concurrent double booking | 8–10 customers send the same booking at the same moment | exactly **one** 201, all others 409. Tested on a replica set (transactions) **and** on a standalone server (lock) | Auto |
| 9c | Date-range availability filter | `GET /vehicles?startDate&endDate` covering #7 | the booked vehicle is excluded | Auto, UI |
| 10 | Cancel a booking | `PUT /bookings/:id/cancel` as owner | 200; `cancelled`; cancelling again returns 400; the dates can be booked again | Auto, PM, UI |
| 11 | Create a simulated payment | `POST /payments` with a fake `amount` | 201; `pending`; amount equals the booking total; `TXN-...` id | Auto, PM, UI |
| 11a | Duplicate payment | pay the same booking again | 409 | Auto, PM |
| 11b | Mark paid twice at once | two parallel `PUT /payments/:id/status {paid}` | one 200, one 409 | Auto |
| 11c | Customer marks own payment paid | `PUT /payments/:id/status` as customer | 403 | Auto, PM |
| 12 | Booking workflow | pending → completed (invalid) → confirmed → active → completed | invalid jump returns 400; `active` sets the vehicle to `rented`; `completed` sets it back to `available`; deleting the vehicle while active returns 409 | Auto, PM, UI |
| 13 | Dashboard statistics | `GET /dashboard/stats` after the steps above | counts match the data (vehicles, customers, bookings by status); revenue equals the sum of **paid** payments; recent and most-rented lists are filled | Auto, PM, UI |
| 14 | Admin route as a customer | `GET /dashboard/stats`, `POST /categories`, `GET /customers`, `GET /bookings` with a customer token | 403 | Auto, PM, UI (redirected to `/`) |
| 14a | Protected route without a token | `GET /auth/me` with no header | 401 | Auto, PM |
| 15 | Another customer's booking | customer B calls `GET /bookings/:idOfA` and `PUT /bookings/:idOfA/cancel` | 403 | Auto, PM |
| 16 | Profile update cannot change role | `PUT /customers/:self` with `role: admin` | 200; role is still `customer`. Updating another customer returns 403 | Auto, PM, UI |
| 17 | Change password | `PUT /auth/change-password` | 200; logging in with the new password works | Auto, PM, UI |
| 18 | NoSQL injection | login with `{ "email": { "$gt": "" } }` | operator stripped → 400 validation error, no login | Auto |
| 19 | Unknown route / bad id | `GET /api/nothing`, `GET /vehicles/not-an-id` | 404 / 400 | Auto |
| 20 | Delete category in use | `DELETE /categories/:id` while vehicles use it | 409 | Auto, PM (temp category deleted with 200) |

## 3. Frontend walkthrough (manual)

1. Register a new customer and check that you are logged in and redirected to `/`.
2. Filter vehicles by fuel type, price, seats and dates; try sorting and pagination.
3. Open a vehicle, click **Book this vehicle**, choose dates, and check the live availability message and price.
4. Submit, then confirm the booking appears in **My Bookings** as *pending*.
5. In a second browser profile, register another customer and try to book overlapping dates. The form shows *not available* and the API returns 409 if forced.
6. Click **Pay** and choose a method. The payment shows as *pending* in **Payments**.
7. Log in as admin. On **Payments**, mark the payment *paid*. On **Bookings**, confirm → start → complete. Then check the **Dashboard** figures.
8. As a customer, visit `/admin` directly and check that you are redirected.
9. Cancel a future booking from **My Bookings** and check that its dates become bookable again.

## 4. Results log

Fill this in each time you run the tests.

| Date | Runner | Automated (`npm test`) | Postman (Newman) | Notes |
|---|---|---|---|---|
| | | | | |
