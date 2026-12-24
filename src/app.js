const express = require('express');
const logger = require('./middleware/logger');
const { notFound, errorHandler } = require('./middleware/errorHandler');
require('./events/listeners');

const app = express();
app.use(express.json());
app.use(logger);

app.use('/api/customers', require('./routes/customers'));
app.use('/api/vehicles', require('./routes/vehicles'));
app.use('/api/service-bookings', require('./routes/bookings'));
app.use('/api/service-records', require('./routes/serviceRecords'));
app.use('/api/invoices', require('./routes/invoices'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
