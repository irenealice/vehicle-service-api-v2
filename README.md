# Service Record & Maintenance History (Member 3)

## Run (Node 20+)
    npm install
    npm start

Import `postman/service-records.postman_collection.json` and run it in order.

## Endpoints (/api/service-records)
| Method | Path | Purpose |
|---|---|---|
| POST | / | Record work: bookingId, workDescription, partsCost, labourCost, status (optional) |
| GET | /:id | One record (extra) |
| PATCH | /:id | Update or complete a record (extra) |
| GET | /booking/:bookingId | Records and cost totals |
| GET | /vehicle/:vehicleId | Maintenance history |

## Team contract
- Data files: `data/vehicles.json`, `data/serviceBookings.json`, `data/serviceRecords.json`, each a JSON array.
- Field names exactly as in the project brief. Booking statuses include Booked, Completed, Cancelled.
- All events go through `src/events/eventBus.js`.
- Member 2: listen for `serviceCompleted`; when `allRecordsCompleted` is true you may mark the booking Completed (no more work can be added after that).
- Member 4: use `getByBooking(bookingId)` for parts and labour totals; check record statuses before invoicing.

## Merging
- `vehicles.json` and `serviceBookings.json` here are sample data. Keep your teammates' versions.
- Combine `app.js`, `server.js`, `package.json` and shared helpers by hand; keep one copy of each.
