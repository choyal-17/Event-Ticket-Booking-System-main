const { AppError } = require('../utils/errors');

/**
 * Express global error-handling middleware returning consistent { detail } JSON responses.
 */
function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ detail: err.detail });
  }

  // Mongoose duplicate key error
  if (err && err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({ detail: `Duplicate value for ${field}.` });
  }

  // Mongoose validation error
  if (err && err.name === 'ValidationError') {
    const firstError = Object.values(err.errors || {})[0];
    const message = firstError ? firstError.message : 'Validation failed.';
    return res.status(422).json({ detail: message });
  }

  // Mongoose invalid ObjectId cast error
  if (err && err.name === 'CastError') {
    return res.status(404).json({ detail: 'Requested resource was not found.' });
  }

  // Invalid JSON body
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ detail: 'Malformed JSON request body.' });
  }

  return res.status(500).json({ detail: 'Internal server error.' });
}

module.exports = { errorHandler };
