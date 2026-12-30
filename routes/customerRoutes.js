const express = require('express');
const router = express.Router();

const {
    createCustomer,
    getCustomerById
} = require('../controllers/customerController');

// Register a new customer
router.post('/', createCustomer);

// Retrieve customer by ID
router.get('/:id', getCustomerById);

module.exports = router;