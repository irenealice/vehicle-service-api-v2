const events = require('./index');

events.on('serviceBooked', (b) => console.log(`[EVENT] serviceBooked ${b.bookingId} on ${b.serviceDate}`));
events.on('serviceCompleted', (b) => console.log(`[EVENT] serviceCompleted ${b.bookingId}`));
events.on('invoiceGenerated', (i) => console.log(`[EVENT] invoiceGenerated ${i.invoiceId} total ${i.totalAmount}`));
events.on('paymentRecorded', (i) => console.log(`[EVENT] paymentRecorded ${i.invoiceId}`));
