# Vehicle Service and Maintenance Management API
Node.js + Express REST API with JSON file storage.

## Run
    npm install
    npm start      # http://localhost:3000
    npm test

## Endpoints (prefix /api)
| Method | Path |
|---|---|
| POST, GET | /customers, /customers/:id |
| POST, GET | /vehicles, /vehicles/:id, /vehicles/customer/:customerId |
| PATCH | /vehicles/:id/odometer |
| POST, GET | /service-bookings (filters: date, status), /service-bookings/:id |
| PATCH | /service-bookings/:id, /service-bookings/:id/cancel |
| POST, PATCH | /service-records, /service-records/:id |
| GET | /service-records/booking/:bookingId, /service-records/vehicle/:vehicleId |
| POST, GET, PATCH | /invoices, /invoices/:id, /invoices/:id/payment |

## Flow and rules
- Booking: booked → in_progress (first record) → completed; or cancelled.
- One active booking per vehicle; unique registration numbers.
- Invoices need a completed booking; totals are calculated on the server.
- Cancelling a completed booking needs `correctionReason` and `approvedBy`; its unpaid invoice is voided, and paid ones block it.
- A lower odometer reading needs `correctionReason`.

## Postman
Import `postman/vehicle-service.postman_collection.json` and run the whole collection in order.

## Structure
`src/routes` (Express Router), `src/services` (invoice calculation), `src/events` (EventEmitter),
`src/middleware`, `src/utils` (fs persistence, validation), `data` (JSON files).
