const notFound = (req, res) => res.status(404).json({ error: 'Route not found' });

// Express recognises an error handler by its four parameters.
const errorHandler = (err, req, res, next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Internal server error' : err.message });
};

module.exports = { notFound, errorHandler };
