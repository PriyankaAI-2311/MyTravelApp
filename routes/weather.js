const express = require('express');
const router = express.Router();
const { getWeatherForecast } = require('../services/weatherService');

// GET /api/weather?destination=&startDate=&days=7
router.get('/', async (req, res, next) => {
  const { destination, startDate, days = 7 } = req.query;
  if (!destination) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'destination is required' } });
  }
  try {
    const result = await getWeatherForecast(
      destination,
      startDate || new Date().toISOString().split('T')[0],
      parseInt(days, 10)
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
