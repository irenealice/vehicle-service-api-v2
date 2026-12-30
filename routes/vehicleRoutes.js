const express = require('express');
const router = express.Router();

const {
    createVehicle,
    getAllVehicles,
    getVehicleById,
    getVehiclesByCustomer,
    updateVehicle
} = require('../controllers/vehicleController');

// Register a new vehicle
router.post('/', createVehicle);

// Retrieve all vehicles
router.get('/', getAllVehicles);

// Retrieve vehicles belonging to a customer
router.get('/customer/:customerId', getVehiclesByCustomer);

// Retrieve vehicle by ID
router.get('/:id', getVehicleById);

// Update vehicle details
router.put('/:id', updateVehicle);

module.exports = router;