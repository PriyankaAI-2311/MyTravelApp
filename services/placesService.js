const axios = require('axios');
const { getCached, setCache } = require('../db/database');

const PLACES_BASE = 'https://maps.googleapis.com/maps/api/place';

async function searchPlaces(destination, type = 'tourist_attraction') {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) {
    return { available: false, reason: 'Google Places API key not configured', places: [] };
  }

  const cacheKey = { destination, type };
  const cached = await getCached('places', cacheKey);
  if (cached) return cached;

  try {
    const res = await axios.get(`${PLACES_BASE}/textsearch/json`, {
      params: {
        query: `top attractions in ${destination}`,
        type,
        key: apiKey
      },
      timeout: 8000
    });

    const places = (res.data.results || []).slice(0, 10).map(p => ({
      placeId: p.place_id,
      name: p.name,
      address: p.formatted_address,
      rating: p.rating,
      userRatingsTotal: p.user_ratings_total,
      types: p.types,
      photoReference: p.photos?.[0]?.photo_reference || null
    }));

    const result = { available: true, places };
    await setCache('places', cacheKey, result, 86400);
    return result;
  } catch (err) {
    console.error('[PlacesService]', err.message);
    return { available: false, reason: err.message, places: [] };
  }
}

async function autocomplete(query) {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) return [];

  try {
    const res = await axios.get(`${PLACES_BASE}/autocomplete/json`, {
      params: { input: query, types: '(cities)', key: apiKey },
      timeout: 5000
    });

    return (res.data.predictions || []).map(p => ({
      placeId: p.place_id,
      description: p.description,
      mainText: p.structured_formatting.main_text,
      secondaryText: p.structured_formatting.secondary_text || ''
    }));
  } catch (err) {
    console.error('[PlacesService autocomplete]', err.message);
    return [];
  }
}

module.exports = { searchPlaces, autocomplete };
