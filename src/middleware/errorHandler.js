exports.notFound = (req, res) =>
  res.status(404).json({ success: false, message: 'Route not found' });

exports.errorHandler = (err, req, res, next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({
    success: false,
    message: status === 500 ? 'Internal server error' : err.message,
  });
};
