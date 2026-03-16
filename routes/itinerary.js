const express = require('express');
const router = express.Router();
const { validatePlanRequest } = require('../middleware/validate');
const { generateItinerary } = require('../services/claudeService');
const { searchTravelVlogs } = require('../services/youtubeService');
const { searchPlaces } = require('../services/placesService');
const { searchHotels } = require('../services/bookingService');
const { searchActivities } = require('../services/viatorService');
const { getWeatherForecast } = require('../services/weatherService');
const { getDestinationInfo } = require('../services/wikipediaService');
const { saveItinerary, getItinerary, listItineraries } = require('../db/database');

// POST /api/itinerary/plan
router.post('/plan', validatePlanRequest, async (req, res, next) => {
  const { destination, startDate, duration } = req.body;

  const checkOutDate = new Date(startDate);
  checkOutDate.setDate(checkOutDate.getDate() + duration);
  const checkOut = checkOutDate.toISOString().split('T')[0];

  try {
    // Fan-out: call all external services in parallel
    const [wikiRes, weatherRes, placesRes, vlogsRes, hotelsRes, activitiesRes] =
      await Promise.allSettled([
        getDestinationInfo(destination),
        getWeatherForecast(destination, startDate, duration),
        searchPlaces(destination, 'tourist_attraction'),
        searchTravelVlogs(destination),
        searchHotels(destination, startDate, checkOut, 2),
        searchActivities(destination)
      ]);

    const destinationInfo = wikiRes.status === 'fulfilled' ? wikiRes.value : { extract: '', thumbnail: null, contentUrl: null };
    const weather       = weatherRes.status === 'fulfilled' ? weatherRes.value : { available: false, forecast: [] };
    const places        = placesRes.status === 'fulfilled' ? placesRes.value : { available: false, places: [] };
    const vlogsData     = vlogsRes.status === 'fulfilled' ? vlogsRes.value : { available: false, vlogs: [] };
    const hotelsData    = hotelsRes.status === 'fulfilled' ? hotelsRes.value : { available: false, hotels: [] };
    const activitiesData = activitiesRes.status === 'fulfilled' ? activitiesRes.value : { available: false, activities: [] };

    // Generate AI itinerary via Claude
    const itineraryDays = await generateItinerary({
      destination,
      startDate,
      duration,
      destinationInfo,
      places,
      activities: activitiesData,
      weather
    });

    // Collect service warnings
    const serviceWarnings = [];
    if (!weather.available)      serviceWarnings.push({ service: 'weather',     message: weather.reason     || 'Weather data unavailable' });
    else if (duration > 5)       serviceWarnings.push({ service: 'weather',     message: 'Forecast available for first 5 days only (OpenWeatherMap free tier)' });
    if (!hotelsData.available)   serviceWarnings.push({ service: 'hotels',      message: hotelsData.reason  || 'Hotel data unavailable' });
    if (!activitiesData.available) serviceWarnings.push({ service: 'activities', message: activitiesData.reason || 'Activities data unavailable' });
    if (!vlogsData.available)    serviceWarnings.push({ service: 'vlogs',       message: vlogsData.reason   || 'YouTube vlogs unavailable' });

    const payload = {
      destination,
      startDate,
      duration,
      generatedAt: new Date().toISOString(),
      destinationSummary: destinationInfo,
      weather: weather.forecast || [],
      hotels: hotelsData.hotels || [],
      activities: activitiesData.activities || [],
      vlogs: vlogsData.vlogs || [],
      itinerary: itineraryDays,
      partnerLinks: {
        makemytrip: `https://www.makemytrip.com/hotels/?city=${encodeURIComponent(destination)}`,
        trivago:    `https://www.trivago.com/?query=${encodeURIComponent(destination)}`,
        viator:     `https://www.viator.com/searchResults/all?text=${encodeURIComponent(destination)}`,
        note: 'MakeMyTrip and Trivago have no public APIs — these are direct search links.'
      },
      serviceWarnings
    };

    const itineraryId = await saveItinerary(destination, startDate, duration, payload);
    payload.itineraryId = itineraryId;

    res.json(payload);
  } catch (err) {
    next(err);
  }
});

// GET /api/itinerary
router.get('/', async (req, res, next) => {
  try {
    res.json(await listItineraries(20));
  } catch (err) {
    next(err);
  }
});

// GET /api/itinerary/:id
router.get('/:id', async (req, res, next) => {
  try {
    const record = await getItinerary(parseInt(req.params.id, 10));
    if (!record) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Itinerary not found' } });
    }
    res.json(record.response_json || record);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
