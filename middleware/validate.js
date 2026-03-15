function validatePlanRequest(req, res, next) {
  const { destination, startDate, duration } = req.body;
  const fields = {};

  if (!destination || typeof destination !== 'string' || destination.trim().length === 0) {
    fields.destination = 'Destination is required';
  }

  if (!startDate || !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
    fields.startDate = 'Start date must be in YYYY-MM-DD format';
  } else if (isNaN(new Date(startDate).getTime())) {
    fields.startDate = 'Start date is not a valid date';
  }

  const dur = parseInt(duration, 10);
  if (!duration || isNaN(dur) || dur < 1 || dur > 30) {
    fields.duration = 'Duration must be between 1 and 30 days';
  }

  if (Object.keys(fields).length > 0) {
    const err = new Error('Validation failed');
    err.type = 'VALIDATION_ERROR';
    err.fields = fields;
    return next(err);
  }

  req.body.destination = destination.trim();
  req.body.duration = dur;
  next();
}

module.exports = { validatePlanRequest };
