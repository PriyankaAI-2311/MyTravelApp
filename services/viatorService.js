const axios = require('axios');
const { getCached, setCache } = require('../db/database');

async function searchActivities(destination) {
  const apiKey = process.env.VIATOR_API_KEY;
  if (!apiKey) {
    return {
      available: false,
      reason: 'Viator Partner API key not configured — add VIATOR_API_KEY to .env',
      activities: []
    };
  }

  const cacheKey = { destination };
  const cached = await getCached('viator', cacheKey);
  if (cached) return cached;

  try {
    const res = await axios.post(
      'https://api.viator.com/partner/search/freetext',
      {
        searchTerm: destination,
        currency: 'USD',
        count: 10,
        startIndex: 0
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'Accept-Language': 'en-US'
        },
        timeout: 10000
      }
    );

    const items = res.data.products || res.data.results || [];

    const activities = items.slice(0, 10).map(item => ({
      activityId: item.productCode || item.id || String(Math.random()),
      source: 'viator',
      title: item.title || '',
      description: item.description || item.shortDescription || '',
      price: item.pricing?.summary?.fromPrice || item.price?.amount || null,
      currency: 'USD',
      thumbnailUrl: item.images?.[0]?.variants?.[0]?.url || item.thumbnailHiResURL || null,
      bookingUrl:
        item.productUrl ||
        `https://www.viator.com/searchResults/all?text=${encodeURIComponent(destination)}`,
      rating: item.reviews?.combinedAverageRating || item.rating || null,
      reviewCount: item.reviews?.totalReviews || item.reviewCount || 0
    }));

    const result = { available: true, activities };
    await setCache('viator', cacheKey, result, 1800);
    return result;
  } catch (err) {
    if (err.response?.status === 401 || err.response?.status === 403) {
      return { available: false, reason: 'Viator API key invalid or unauthorized', activities: [] };
    }
    console.error('[ViatorService]', err.message);
    return { available: false, reason: err.message, activities: [] };
  }
}

module.exports = { searchActivities };
