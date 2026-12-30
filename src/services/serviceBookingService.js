const { readJsonArray, writeJsonArray, bookingsFile } = require('../utils/jsonStore');
const { findVehicleById } = require('./vehicleRepository');
const events = require('../events/eventEmitter');

const ACTIVE_STATUSES = ['Pending', 'Confirmed', 'In Progress'];
const ALL_STATUSES = [...ACTIVE_STATUSES, 'Completed', 'Cancelled'];
const STATUS_TRANSITIONS = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['In Progress', 'Cancelled'],
  'In Progress': ['Completed'],
  Completed: [],
  Cancelled: []
};

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function generateBookingId(bookings) {
  const highest = bookings.reduce((max, booking) => {
    const match = /^B(\d+)$/.exec(booking.bookingId || '');
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `B${String(highest + 1).padStart(3, '0')}`;
}

function hasConflict(bookings, vehicleId, serviceDate, excludeBookingId) {
  return bookings.some(booking =>
    booking.bookingId !== excludeBookingId &&
    booking.vehicleId === vehicleId &&
    booking.serviceDate === serviceDate &&
    ACTIVE_STATUSES.includes(booking.status)
  );
}

async function listBookings({ date, status } = {}) {
  let bookings = await readJsonArray(bookingsFile());
  if (date !== undefined) {
    if (!isValidDate(date)) throw Object.assign(new Error('date must be a real YYYY-MM-DD date'), { statusCode: 400 });
    bookings = bookings.filter(booking => booking.serviceDate === date);
  }
  if (status !== undefined) {
    if (!ALL_STATUSES.includes(status)) throw Object.assign(new Error('Invalid booking status filter'), { statusCode: 400 });
    bookings = bookings.filter(booking => booking.status === status);
  }
  return bookings;
}

async function getBooking(bookingId) {
  const bookings = await readJsonArray(bookingsFile());
  return bookings.find(booking => booking.bookingId === bookingId) || null;
}

async function createBooking({ vehicleId, serviceDate, serviceType }) {
  if (![vehicleId, serviceDate, serviceType].every(value => typeof value === 'string' && value.trim())) {
    throw Object.assign(new Error('vehicleId, serviceDate and serviceType are required'), { statusCode: 400 });
  }
  if (!isValidDate(serviceDate)) {
    throw Object.assign(new Error('serviceDate must be a real YYYY-MM-DD date'), { statusCode: 400 });
  }

  const vehicle = await findVehicleById(vehicleId);
  if (!vehicle) throw Object.assign(new Error('Vehicle not found in the existing Vehicle module'), { statusCode: 404 });

  const bookings = await readJsonArray(bookingsFile());
  if (hasConflict(bookings, vehicleId, serviceDate)) {
    throw Object.assign(new Error('Vehicle already has an active booking on this date'), { statusCode: 409 });
  }

  const booking = {
    bookingId: generateBookingId(bookings),
    vehicleId,
    serviceDate,
    serviceType: serviceType.trim(),
    status: 'Pending'
  };
  bookings.push(booking);
  await writeJsonArray(bookingsFile(), bookings);
  events.emit('serviceBooked', booking);
  return booking;
}

async function updateBooking(bookingId, changes) {
  const allowed = ['vehicleId', 'serviceDate', 'serviceType'];
  const keys = Object.keys(changes || {});
  if (!keys.length || keys.some(key => !allowed.includes(key))) {
    throw Object.assign(new Error('Only vehicleId, serviceDate and serviceType may be updated'), { statusCode: 400 });
  }

  const bookings = await readJsonArray(bookingsFile());
  const index = bookings.findIndex(booking => booking.bookingId === bookingId);
  if (index === -1) throw Object.assign(new Error('Booking not found'), { statusCode: 404 });

  const current = bookings[index];
  if (!ACTIVE_STATUSES.includes(current.status)) {
    throw Object.assign(new Error('Only active bookings can be updated'), { statusCode: 409 });
  }

  const updated = { ...current, ...changes };
  if (typeof updated.vehicleId !== 'string' || !updated.vehicleId.trim()) {
    throw Object.assign(new Error('Invalid vehicleId'), { statusCode: 400 });
  }
  if (typeof updated.serviceType !== 'string' || !updated.serviceType.trim()) {
    throw Object.assign(new Error('Invalid serviceType'), { statusCode: 400 });
  }
  if (!isValidDate(updated.serviceDate)) {
    throw Object.assign(new Error('serviceDate must be a real YYYY-MM-DD date'), { statusCode: 400 });
  }

  if (changes.vehicleId !== undefined) {
    const vehicle = await findVehicleById(updated.vehicleId);
    if (!vehicle) throw Object.assign(new Error('Vehicle not found in the existing Vehicle module'), { statusCode: 404 });
  }
  if (hasConflict(bookings, updated.vehicleId, updated.serviceDate, bookingId)) {
    throw Object.assign(new Error('Vehicle already has an active booking on this date'), { statusCode: 409 });
  }

  updated.serviceType = updated.serviceType.trim();
  bookings[index] = updated;
  await writeJsonArray(bookingsFile(), bookings);
  return updated;
}

async function changeBookingStatus(bookingId, status) {
  if (!ALL_STATUSES.includes(status)) {
    throw Object.assign(new Error('Invalid booking status'), { statusCode: 400 });
  }
  const bookings = await readJsonArray(bookingsFile());
  const index = bookings.findIndex(booking => booking.bookingId === bookingId);
  if (index === -1) throw Object.assign(new Error('Booking not found'), { statusCode: 404 });

  const booking = bookings[index];
  if (!(STATUS_TRANSITIONS[booking.status] || []).includes(status)) {
    throw Object.assign(new Error(`Cannot change status from ${booking.status} to ${status}`), { statusCode: 409 });
  }
  booking.status = status;
  await writeJsonArray(bookingsFile(), bookings);
  if (status === 'Completed') events.emit('serviceBookingCompleted', booking);
  if (status === 'Cancelled') events.emit('serviceBookingCancelled', booking);
  return booking;
}

async function cancelBooking(bookingId) {
  return changeBookingStatus(bookingId, 'Cancelled');
}

module.exports = {
  ACTIVE_STATUSES, ALL_STATUSES, isValidDate,
  listBookings, getBooking, createBooking,
  updateBooking, changeBookingStatus, cancelBooking
};
