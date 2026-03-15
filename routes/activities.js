const express = require('express');
const router = express.Router();
const { searchActivities } = require('../services/viatorService');
const { searchPlaces } = require('../services/placesService');

// GET /api/activities?destination=
router.get('/', async (req, res, next) => {
  const { destination } = req.query;
  if (!destination) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'destination is required' } });
  }

  try {
    const [viatorRes, placesRes] = await Promise.allSettled([
      searchActivities(destination),
      searchPlaces(destination, 'tourist_attraction')
    ]);

    const viatorActivities = viatorRes.status === 'fulfilled' ? viatorRes.value.activities || [] : [];
    const placeActivities = placesRes.status === 'fulfilled'
      ? (placesRes.value.places || []).map(p => ({
          activityId: p.placeId,
          source: 'google_places',
          title: p.name,
          description: p.address,
          price: null,
          currency: null,
          thumbnailUrl: null,
          bookingUrl: `https://www.google.com/maps/place/?q=place_id:${p.placeId}`,
          rating: p.rating,
          reviewCount: p.userRatingsTotal
        }))
      : [];

    res.json({ available: true, activities: [...viatorActivities, ...placeActivities] });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
