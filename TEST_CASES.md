# Test Cases

Run live tests with MongoDB and `npx nodemon server.js` on port 3000.
Start the command from the repository root (not `backend/`). Root `.env` is preferred; `backend/.env` is used only if root `.env` is absent. Atlas IP allow-list failures require adding the current IP in Network Access; `querySrv` failures can be retried with `USE_PUBLIC_DNS=true` or Atlas's standard `mongodb://` URI.

| ID | Method | Endpoint | Scenario | Input | Expected Status | Expected Response |
|---|---|---|---|---|---:|---|
| TC-001 | GET | `/` | Load frontend | None | 200 | HTML |
| TC-002 | GET | `/api/health` | Health check | None | 200 | `success=true`, database connected |
| TC-003 | GET | `/api/does-not-exist` | Unknown API route | None | 404 | JSON route-not-found |
| TC-004 | POST | `/api/auth/register` | Missing fields | `{}` | 400 | Field validation errors |
| TC-005 | POST | `/api/auth/register` | Weak password | Short password | 400 | Password validation error |
| TC-006 | POST | `/api/auth/register` | Valid customer | Name, email, password, phone | 201 | User and token |
| TC-007 | POST | `/api/auth/register` | Duplicate email | Existing email | 409 | Duplicate account message |
| TC-008 | POST | `/api/auth/login` | Valid login | Registered credentials | 200 | User and token |
| TC-009 | POST | `/api/auth/login` | Wrong password | Invalid password | 401 | Invalid credentials |
| TC-010 | GET | `/api/auth/me` | Missing token | No Authorization header | 401 | Not authorized |
| TC-011 | GET | `/api/auth/me` | Invalid token | `Bearer invalid` | 401 | Invalid token |
| TC-012 | POST | `/api/vehicles` | Customer creates vehicle | Customer token | 403 | Forbidden |
| TC-013 | POST | `/api/vehicles` | Missing fields | `{}` with admin token | 400 | Validation errors |
| TC-014 | POST | `/api/vehicles` | Negative price | Price `-1` | 400 | Price validation error |
| TC-015 | POST | `/api/vehicles` | Valid vehicle | Required vehicle fields | 201 | Created vehicle |
| TC-016 | POST | `/api/vehicles` | Duplicate registration | Existing registration | 409 | Duplicate vehicle |
| TC-017 | GET | `/api/vehicles` | Filter/search | Query params | 200 | Vehicle array and pagination |
| TC-018 | GET | `/api/vehicles/not-an-id` | Invalid vehicle ID | Invalid ID | 400 | Invalid ID |
| TC-019 | GET | `/api/vehicles/:id` | Valid ID | Existing ID | 200 | Vehicle details |
| TC-020 | GET | `/api/vehicles/:id` | Missing ID | Random ObjectId | 404 | Vehicle not found |
| TC-021 | PUT | `/api/vehicles/:id` | Valid update | Admin token and fields | 200 | Updated vehicle |
| TC-022 | DELETE | `/api/vehicles/:id` | Double delete | Deleted ID twice | 200 then 404 | Success then not found |
| TC-023 | POST | `/api/bookings` | Past start date | Yesterday | 400 | Past date rejected |
| TC-024 | POST | `/api/bookings` | End before start | Reversed dates | 400 | Invalid date range |
| TC-025 | POST | `/api/bookings` | Invalid vehicle ID | `invalid` | 400 | Invalid vehicle ID |
| TC-026 | POST | `/api/bookings` | Missing vehicle | Random ObjectId | 404 | Vehicle not found |
| TC-027 | POST | `/api/bookings` | Valid booking | Future dates | 201 | Server-calculated total |
| TC-028 | POST | `/api/bookings` | Tampered total | `totalPrice: 1` | 201 | Ignored client total |
| TC-029 | POST | `/api/bookings` | Overlapping booking | Conflicting dates | 409 | Vehicle unavailable |
| TC-030 | PUT | `/api/bookings/:id/status` | Invalid transition | Completed -> cancelled | 400 | Transition rejected |
| TC-031 | PUT | `/api/bookings/:id/status` | Return flow | Active -> completed | 200 | Booking completed |
| TC-032 | PUT | `/api/bookings/:id/cancel` | Valid cancellation | Pending/confirmed | 200 | Cancelled and payment settled |
| TC-033 | POST | `/api/anything` | Malformed JSON | Invalid JSON body | 400 | Malformed JSON |
| TC-034 | POST | `/api/health` | Wrong HTTP method | None | 404 | Route-not-found JSON |
| TC-035 | GET | `/api/vehicles/:id/availability` | Public date quote | Existing vehicle, future dates | 200 | Availability and server-calculated total |
| TC-036 | GET | `/api/vehicles` | Sort aliases | `sort=price_asc`, `price_desc`, or `newest` | 200 | Vehicles returned in requested order |
| TC-037 | GET | `/api/vehicles/stats` | Live fleet statistics | None | 200 | Vehicle totals, available count, category count, and starting rate |
