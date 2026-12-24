const router = require('express').Router();
const store = require('../utils/store');
const events = require('../events');
const { ApiError, newId, requireText, requireDate, findById } = require('../utils/helpers');

const ACTIVE = ['booked', 'in_progress'];

router.post('/', async (req, res) => {
  const data = requireText(req.body, 'vehicleId', 'serviceType');
  data.serviceDate = requireDate(req.body.serviceDate, 'serviceDate');
  const booking = await store.transaction((db) => {
    findById(db.vehicles, 'vehicleId', data.vehicleId);
    if (db.bookings.some((b) => b.vehicleId === data.vehicleId && ACTIVE.includes(b.status))) {
      throw new ApiError(409, 'Vehicle already has an active booking');
    }
    const item = { bookingId: newId('BKG'), ...data, status: 'booked', corrections: [] };
    db.bookings.push(item);
    return item;
  });
  events.emit('serviceBooked', booking);
  res.status(201).json(booking);
});

router.get('/', async (req, res) => {
  const { date, status } = req.query;
  if (date) requireDate(date, 'date');
  const { bookings } = await store.read();
  res.json(bookings.filter((b) => (!date || b.serviceDate === date) && (!status || b.status === status)));
});

router.get('/:id', async (req, res) => {
  const db = await store.read();
  res.json(findById(db.bookings, 'bookingId', req.params.id));
});

// Update date or type, or mark as completed.
router.patch('/:id', async (req, res) => {
  const { serviceDate, serviceType, status } = req.body || {};
  if (serviceDate === undefined && serviceType === undefined && status === undefined) {
    throw new ApiError(400, 'Send serviceDate, serviceType or status');
  }
  if (status !== undefined && status !== 'completed') {
    throw new ApiError(400, "status can only be set to 'completed' here; use /cancel to cancel");
  }
  const booking = await store.transaction((db) => {
    const b = findById(db.bookings, 'bookingId', req.params.id);
    if (!ACTIVE.includes(b.status)) throw new ApiError(409, `A ${b.status} booking cannot be updated`);
    const next = { ...b };
    if (serviceDate !== undefined) next.serviceDate = requireDate(serviceDate, 'serviceDate');
    if (serviceType !== undefined) next.serviceType = requireText(req.body, 'serviceType').serviceType;
    if (status === 'completed') {
      const records = db.serviceRecords.filter((r) => r.bookingId === b.bookingId);
      if (!records.length || records.some((r) => r.status !== 'completed')) {
        throw new ApiError(409, 'Booking needs service records, all of them completed');
      }
      next.status = 'completed';
    }
    return Object.assign(b, next);
  });
  if (status === 'completed') events.emit('serviceCompleted', booking);
  res.json(booking);
});

router.patch('/:id/cancel', async (req, res) => {
  const booking = await store.transaction((db) => {
    const b = findById(db.bookings, 'bookingId', req.params.id);
    if (b.status === 'cancelled') throw new ApiError(409, 'Booking is already cancelled');
    if (b.status === 'completed') {
      // Documented correction process: reason and approver are mandatory.
      const { correctionReason, approvedBy } = requireText(req.body, 'correctionReason', 'approvedBy');
      const invoice = db.invoices.find((i) => i.bookingId === b.bookingId && i.paymentStatus !== 'void');
      if (invoice?.paymentStatus === 'paid') throw new ApiError(409, 'Cannot cancel a booking with a paid invoice');
      if (invoice) invoice.paymentStatus = 'void';
      b.corrections.push({ reason: correctionReason, approvedBy, at: new Date().toISOString() });
    }
    b.status = 'cancelled';
    return b;
  });
  res.json(booking);
});

module.exports = router;
