const express = require('express');
const router = express.Router();
const { searchHotels } = require('../services/bookingService');

// GET /api/hotels?destination=&checkIn=&checkOut=&guests=2
router.get('/', async (req, res, next) => {
  const { destination, checkIn, checkOut, guests = 2 } = req.query;
  if (!destination) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'destination is required' } });
  }
  try {
    const result = await searchHotels(destination, checkIn, checkOut, parseInt(guests, 10));
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
