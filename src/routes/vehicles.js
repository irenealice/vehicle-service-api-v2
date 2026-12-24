const router = require('express').Router();
const store = require('../utils/store');
const { ApiError, newId, requireText, requireAmount, findById } = require('../utils/helpers');

router.post('/', async (req, res) => {
  const data = requireText(req.body, 'customerId', 'registrationNumber', 'model', 'fuelType');
  data.registrationNumber = data.registrationNumber.replace(/[\s-]/g, '').toUpperCase();
  data.odometer = requireAmount(req.body.odometer, 'odometer');
  const vehicle = await store.transaction((db) => {
    findById(db.customers, 'customerId', data.customerId);
    if (db.vehicles.some((v) => v.registrationNumber === data.registrationNumber)) {
      throw new ApiError(409, 'Registration number already exists');
    }
    const item = { vehicleId: newId('VEH'), ...data, odometerCorrections: [] };
    db.vehicles.push(item);
    return item;
  });
  res.status(201).json(vehicle);
});

router.get('/', async (req, res) => res.json((await store.read()).vehicles));

router.get('/customer/:customerId', async (req, res) => {
  const db = await store.read();
  findById(db.customers, 'customerId', req.params.customerId);
  res.json(db.vehicles.filter((v) => v.customerId === req.params.customerId));
});

router.get('/:id', async (req, res) => {
  const db = await store.read();
  res.json(findById(db.vehicles, 'vehicleId', req.params.id));
});

// A lower reading is accepted only with a correctionReason, which is recorded.
router.patch('/:id/odometer', async (req, res) => {
  const reading = requireAmount(req.body?.odometer, 'odometer');
  const vehicle = await store.transaction((db) => {
    const v = findById(db.vehicles, 'vehicleId', req.params.id);
    if (reading < v.odometer) {
      const { correctionReason } = requireText(req.body, 'correctionReason');
      v.odometerCorrections.push({ from: v.odometer, to: reading, reason: correctionReason, at: new Date().toISOString() });
    }
    v.odometer = reading;
    return v;
  });
  res.json(vehicle);
});

module.exports = router;
