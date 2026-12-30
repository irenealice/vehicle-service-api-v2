const eventBus = require('./eventBus');

eventBus.on('serviceCompleted', ({ serviceRecordId, bookingId }) => {
  console.log(`[serviceCompleted] record ${serviceRecordId}, booking ${bookingId}`);
});
