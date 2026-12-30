const { randomUUID } = require('crypto');
const store = require('../utils/jsonStore');
const AppError = require('../utils/AppError');
const eventBus = require('../events/eventBus');

const RECORDS = 'serviceRecords.json';
const BOOKINGS = 'serviceBookings.json'; // owned by Member 2 (read only here)
const VEHICLES = 'vehicles.json';        // owned by Member 1 (read only here)

async function findBooking(bookingId) {
  const bookings = await store.read(BOOKINGS);
  const booking = bookings.find((b) => b.bookingId === bookingId);
  if (!booking) throw new AppError(404, `Booking ${bookingId} not found`);
  return booking;
}

const sum = (records, key) =>
  Math.round(records.reduce((total, r) => total + r[key], 0) * 100) / 100;

function emitIfCompleted(record, allRecords) {
  if (record.status !== 'Completed') return;
  eventBus.emit('serviceCompleted', {
    serviceRecordId: record.serviceRecordId,
    bookingId: record.bookingId,
    allRecordsCompleted: allRecords
      .filter((r) => r.bookingId === record.bookingId)
      .every((r) => r.status === 'Completed'),
  });
}

async function createRecord({ bookingId, workDescription, partsCost, labourCost, status = 'Pending' }) {
  const booking = await findBooking(bookingId);
  const bookingStatus = String(booking.status).toLowerCase();
  if (['cancelled', 'completed'].includes(bookingStatus)) {
    throw new AppError(409, `Cannot add work to a ${bookingStatus} booking`);
  }

  const record = {
    serviceRecordId: `SR-${randomUUID().slice(0, 8)}`,
    bookingId,
    workDescription: workDescription.trim(),
    partsCost,
    labourCost,
    status,
    createdAt: new Date().toISOString(),
  };
  const all = await store.update(RECORDS, (records) => [...records, record]);
  emitIfCompleted(record, all);
  return record;
}

async function getRecord(id) {
  const record = (await store.read(RECORDS)).find((r) => r.serviceRecordId === id);
  if (!record) throw new AppError(404, `Service record ${id} not found`);
  return record;
}

// Member 4 can call this to calculate invoices
async function getByBooking(bookingId) {
  await findBooking(bookingId);
  const records = (await store.read(RECORDS)).filter((r) => r.bookingId === bookingId);
  return {
    bookingId,
    records,
    totalPartsCost: sum(records, 'partsCost'),
    totalLabourCost: sum(records, 'labourCost'),
  };
}

async function getVehicleHistory(vehicleId) {
  const [vehicles, bookings, records] = await Promise.all(
    [VEHICLES, BOOKINGS, RECORDS].map(store.read)
  );
  const vehicle = vehicles.find((v) => v.vehicleId === vehicleId);
  if (!vehicle) throw new AppError(404, `Vehicle ${vehicleId} not found`);

  const history = bookings
    .filter((b) => b.vehicleId === vehicleId)
    .map((b) => ({ ...b, records: records.filter((r) => r.bookingId === b.bookingId) }))
    .filter((b) => b.records.length > 0)
    .sort((a, b) => String(b.serviceDate).localeCompare(String(a.serviceDate)));

  return { vehicle, totalVisits: history.length, history };
}

async function updateRecord(id, changes) {
  let updated;
  const all = await store.update(RECORDS, (records) => {
    const index = records.findIndex((r) => r.serviceRecordId === id);
    if (index === -1) throw new AppError(404, `Service record ${id} not found`);
    if (records[index].status === 'Completed') {
      throw new AppError(409, 'Completed records cannot be modified');
    }
    updated = { ...records[index], ...changes, updatedAt: new Date().toISOString() };
    return records.with(index, updated);
  });
  emitIfCompleted(updated, all);
  return updated;
}

module.exports = { createRecord, getRecord, getByBooking, getVehicleHistory, updateRecord };
