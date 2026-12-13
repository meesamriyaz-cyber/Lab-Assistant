export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.path}` });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: err.message });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid record ID.' });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: 'A record with that code already exists.' });
  }
  console.error(err);
  res.status(err.status || 500).json({
    message: err.status ? err.message : 'An unexpected server error occurred.'
  });
}
