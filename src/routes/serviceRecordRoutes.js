const router = require('express').Router();
const c = require('../controllers/serviceRecordController');
const asyncHandler = require('../middleware/asyncHandler');
const { validateCreate, validateUpdate } = require('../middleware/validateServiceRecord');

router.post('/', validateCreate, asyncHandler(c.create));
router.get('/booking/:bookingId', asyncHandler(c.getByBooking));
router.get('/vehicle/:vehicleId', asyncHandler(c.getVehicleHistory));
router.get('/:id', asyncHandler(c.getById));
router.patch('/:id', validateUpdate, asyncHandler(c.update));

module.exports = router;
