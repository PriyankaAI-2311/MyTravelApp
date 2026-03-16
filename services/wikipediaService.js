const axios = require('axios');
const { getCached, setCache } = require('../db/database');

async function getDestinationInfo(destination) {
  const cacheKey = { destination };
  const cached = await getCached('wikipedia', cacheKey);
  if (cached) return cached;

  try {
    const searchTerm = encodeURIComponent(destination.split(',')[0].trim());
    const res = await axios.get(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${searchTerm}`,
      {
        headers: { 'User-Agent': 'MyTravelApp/1.0 (travel itinerary planner)' },
        timeout: 8000
      }
    );

    const result = {
      title: res.data.title,
      extract: res.data.extract || '',
      thumbnail: res.data.thumbnail ? res.data.thumbnail.source : null,
      contentUrl: res.data.content_urls ? res.data.content_urls.desktop.page : null
    };

    await setCache('wikipedia', cacheKey, result, 86400);
    return result;
  } catch (err) {
    console.error('[WikipediaService]', err.message);
    return { title: destination, extract: '', thumbnail: null, contentUrl: null };
  }
}

module.exports = { getDestinationInfo };
