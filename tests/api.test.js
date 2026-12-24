const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'vsm-'));
const app = require('../src/app');

test('acceptance flow and business rules', async (t) => {
  const server = app.listen(0);
  t.after(() => server.close());
  const base = `http://localhost:${server.address().port}/api`;
  const call = async (method, url, body, expected) => {
    const res = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
    const json = await res.json();
    assert.strictEqual(res.status, expected, `${method} ${url}: ${JSON.stringify(json)}`);
    return json;
  };

  const c = await call('POST', '/customers', { name: 'Asha', phone: '99999999', email: 'asha@example.com' }, 201);
  const car = { customerId: c.customerId, registrationNumber: 'KA 01 AB 1234', model: 'City', fuelType: 'Petrol', odometer: 1000 };
  const v = await call('POST', '/vehicles', car, 201);
  await call('POST', '/vehicles', car, 409);
  await call('PATCH', `/vehicles/${v.vehicleId}/odometer`, { odometer: 500 }, 400);

  const slot = { vehicleId: v.vehicleId, serviceDate: '2026-12-28', serviceType: 'General' };
  const b = await call('POST', '/service-bookings', slot, 201);
  await call('POST', '/service-bookings', slot, 409);
  await call('POST', '/invoices', { bookingId: b.bookingId }, 409);
  await call('POST', '/invoices', { bookingId: 'BKG-none' }, 404);

  const work = { bookingId: b.bookingId, workDescription: 'Oil change', partsCost: 0.1, labourCost: 0.2 };
  await call('POST', '/service-records', { ...work, partsCost: -1 }, 400);
  await call('POST', '/service-records', work, 201);
  await call('PATCH', `/service-bookings/${b.bookingId}`, { status: 'completed' }, 200);
  await call('PATCH', `/service-bookings/${b.bookingId}/cancel`, {}, 400);

  const inv = await call('POST', '/invoices', { bookingId: b.bookingId }, 201);
  assert.strictEqual(inv.totalAmount, 0.3);
  await call('PATCH', `/invoices/${inv.invoiceId}/payment`, { paymentStatus: 'paid' }, 200);

  const h = await call('GET', `/service-records/vehicle/${v.vehicleId}`, undefined, 200);
  assert.strictEqual(h.history[0].records.length, 1);
});
