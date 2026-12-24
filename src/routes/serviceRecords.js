const router = require('express').Router();
const store = require('../utils/store');
const { ApiError, newId, requireText, requireAmount, findById } = require('../utils/helpers');

const STATUSES = ['pending', 'completed'];
function checkStatus(status) {
  if (!STATUSES.includes(status)) throw new ApiError(400, `status must be one of: ${STATUSES.join(', ')}`);
  return status;
}

function openBooking(db, bookingId) {
  const booking = findById(db.bookings, 'bookingId', bookingId);
  if (!['booked', 'in_progress'].includes(booking.status)) {
    throw new ApiError(409, `Cannot change work on a ${booking.status} booking`);
  }
  return booking;
}

router.post('/', async (req, res) => {
  const data = requireText(req.body, 'bookingId', 'workDescription');
  data.partsCost = requireAmount(req.body.partsCost, 'partsCost');
  data.labourCost = requireAmount(req.body.labourCost, 'labourCost');
  data.status = checkStatus(req.body.status ?? 'completed');
  const record = await store.transaction((db) => {
    openBooking(db, data.bookingId).status = 'in_progress';
    const item = { serviceRecordId: newId('SRV'), ...data };
    db.serviceRecords.push(item);
    return item;
  });
  res.status(201).json(record);
});

router.patch('/:id', async (req, res) => {
  const status = checkStatus(req.body?.status);
  const record = await store.transaction((db) => {
    const r = findById(db.serviceRecords, 'serviceRecordId', req.params.id);
    openBooking(db, r.bookingId);
    r.status = status;
    return r;
  });
  res.json(record);
});

router.get('/booking/:bookingId', async (req, res) => {
  const db = await store.read();
  findById(db.bookings, 'bookingId', req.params.bookingId);
  res.json(db.serviceRecords.filter((r) => r.bookingId === req.params.bookingId));
});

// Full service history of one vehicle, newest first.
router.get('/vehicle/:vehicleId', async (req, res) => {
  const db = await store.read();
  const vehicle = findById(db.vehicles, 'vehicleId', req.params.vehicleId);
  const history = db.bookings
    .filter((b) => b.vehicleId === vehicle.vehicleId)
    .sort((a, b) => b.serviceDate.localeCompare(a.serviceDate))
    .map((b) => ({
      ...b,
      records: db.serviceRecords.filter((r) => r.bookingId === b.bookingId),
      invoices: db.invoices.filter((i) => i.bookingId === b.bookingId),
    }));
  res.json({ vehicle, history });
});

module.exports = router;
