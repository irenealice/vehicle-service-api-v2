const router = require('express').Router();
const store = require('../utils/store');
const events = require('../events');
const { calculateInvoice } = require('../services/invoiceCalculator');
const { ApiError, newId, requireText, findById } = require('../utils/helpers');

router.post('/', async (req, res) => {
  const { bookingId } = requireText(req.body, 'bookingId');
  if (req.body.totalAmount !== undefined) throw new ApiError(400, 'totalAmount is calculated by the server');
  const invoice = await store.transaction((db) => {
    const booking = findById(db.bookings, 'bookingId', bookingId);
    if (booking.status !== 'completed') throw new ApiError(409, 'Only completed bookings can be invoiced');
    if (db.invoices.some((i) => i.bookingId === bookingId && i.paymentStatus !== 'void')) {
      throw new ApiError(409, 'Invoice already exists for this booking');
    }
    const records = db.serviceRecords.filter((r) => r.bookingId === bookingId);
    const item = {
      invoiceId: newId('INV'),
      bookingId,
      ...calculateInvoice(records),
      invoiceDate: new Date().toISOString().slice(0, 10),
      paymentStatus: 'pending',
    };
    db.invoices.push(item);
    return item;
  });
  events.emit('invoiceGenerated', invoice);
  res.status(201).json(invoice);
});

router.get('/:id', async (req, res) => {
  const db = await store.read();
  res.json(findById(db.invoices, 'invoiceId', req.params.id));
});

router.patch('/:id/payment', async (req, res) => {
  if (req.body?.paymentStatus !== 'paid') throw new ApiError(400, "paymentStatus must be 'paid'");
  const invoice = await store.transaction((db) => {
    const i = findById(db.invoices, 'invoiceId', req.params.id);
    if (i.paymentStatus !== 'pending') throw new ApiError(409, `Invoice is already ${i.paymentStatus}`);
    i.paymentStatus = 'paid';
    i.paidAt = new Date().toISOString();
    return i;
  });
  events.emit('paymentRecorded', invoice);
  res.json(invoice);
});

module.exports = router;
