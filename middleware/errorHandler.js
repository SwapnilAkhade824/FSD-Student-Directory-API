/**
 * Catch-all middleware for unmatched routes (404 Not Found).
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
}

/**
 * Centralized Express error-handling middleware.
 * Maps malformed JSON, Mongoose CastError, ValidationError, and Mongo duplicate key errors.
 */
function errorHandler(err, req, res, next) {
  if (
    (err instanceof SyntaxError && err.status === 400 && 'body' in err) ||
    err.type === 'entity.parse.failed'
  ) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'Malformed JSON payload',
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      error: 'Bad Request',
      message: `Invalid ${err.path}: ${err.value}`,
    });
  }

  if (err.name === 'ValidationError') {
    const details = {};
    for (const [field, validationErr] of Object.entries(err.errors || {})) {
      details[field] = validationErr.message;
    }

    return res.status(400).json({
      error: 'Validation Error',
      message: 'Student data validation failed',
      details,
    });
  }

  const duplicateCode = err.code === 11000 || err.cause?.code === 11000;
  if (duplicateCode) {
    const keySource = err.keyValue || err.keyPattern || {};
    const fields = Object.keys(keySource);
    const fieldLabel = fields.length > 0 ? fields.join(', ') : 'unique field';

    return res.status(409).json({
      error: 'Conflict',
      message: `Duplicate value for unique field(s): ${fieldLabel}`,
      details: err.keyValue || {},
    });
  }

  console.error(err);
  const statusCode = err.statusCode || 500;
  const message =
    process.env.NODE_ENV === 'production'
      ? 'An unexpected server error occurred'
      : err.message || 'An unexpected server error occurred';

  return res.status(statusCode).json({
    error: statusCode === 500 ? 'Internal Server Error' : 'Error',
    message,
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
