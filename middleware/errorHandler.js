function errorHandler(err, req, res, next) {
  console.error('[ErrorHandler]', err.message);

  if (err.type === 'VALIDATION_ERROR') {
    return res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: err.message, fields: err.fields || {} }
    });
  }

  if (err.type === 'SERVICE_ERROR') {
    return res.status(502).json({
      error: { code: 'SERVICE_ERROR', message: err.message }
    });
  }

  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred. Please try again.' }
  });
}

module.exports = errorHandler;
