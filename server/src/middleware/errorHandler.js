const mongoose = require('mongoose');

// Wraps async handlers so thrown errors reach the error middleware
exports.asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

exports.validateId = (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid job id' });
  }
  next();
};

exports.notFound = (req, res) => res.status(404).json({ message: 'Route not found' });

// eslint-disable-next-line no-unused-vars
exports.errorHandler = (err, req, res, next) => {
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: errors.join(', '), errors });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid value for ${err.path}` });
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0];
    if (field === 'email') return res.status(409).json({ message: 'An account with this email already exists' });
    if (field === 'nameKey') return res.status(409).json({ message: 'A record with this name already exists' });
    return res.status(409).json({ message: 'A record with this value already exists' });
  }
  console.error(err);
  res.status(500).json({ message: 'Internal server error' });
};
