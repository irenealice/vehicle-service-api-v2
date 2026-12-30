const express = require('express');
const serviceRecordRoutes = require('./routes/serviceRecordRoutes');
const logger = require('./middleware/logger');
const { notFound, errorHandler } = require('./middleware/errorHandler');
require('./events/serviceListeners');

const app = express();
app.use(express.json());
app.use(logger);

// Teammates' routers get mounted here during the merge
app.use('/api/service-records', serviceRecordRoutes);

app.use(notFound);
app.use(errorHandler);
module.exports = app;
