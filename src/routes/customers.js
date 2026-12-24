const router = require('express').Router();
const store = require('../utils/store');
const { ApiError, newId, requireText, findById } = require('../utils/helpers');

router.post('/', async (req, res) => {
  const data = requireText(req.body, 'name', 'phone', 'email');
  data.email = data.email.toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(data.email)) throw new ApiError(400, 'Invalid email');
  const customer = await store.transaction((db) => {
    if (db.customers.some((c) => c.email === data.email)) throw new ApiError(409, 'Email already registered');
    const item = { customerId: newId('CUS'), ...data };
    db.customers.push(item);
    return item;
  });
  res.status(201).json(customer);
});

router.get('/:id', async (req, res) => {
  const db = await store.read();
  res.json(findById(db.customers, 'customerId', req.params.id));
});

module.exports = router;
