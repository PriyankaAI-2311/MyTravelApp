const express = require('express');
const router = express.Router();
const { searchTravelVlogs } = require('../services/youtubeService');

// GET /api/vlogs?destination=
router.get('/', async (req, res, next) => {
  const { destination } = req.query;
  if (!destination) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'destination is required' } });
  }
  try {
    const result = await searchTravelVlogs(destination);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
