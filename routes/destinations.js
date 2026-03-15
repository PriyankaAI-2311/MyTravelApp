const express = require('express');
const router = express.Router();
const { autocomplete } = require('../services/placesService');

// GET /api/destinations/autocomplete?q=
router.get('/autocomplete', async (req, res, next) => {
  const { q } = req.query;
  if (!q || q.length < 2) return res.json([]);

  try {
    const suggestions = await autocomplete(q);
    res.setHeader('Cache-Control', 'max-age=2');
    res.json(suggestions);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
