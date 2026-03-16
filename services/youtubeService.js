const axios = require('axios');
const { getCached, setCache } = require('../db/database');

const YT_BASE = 'https://www.googleapis.com/youtube/v3';

async function searchTravelVlogs(destination) {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    return { available: false, reason: 'YouTube API key not configured', vlogs: [] };
  }

  const cacheKey = { destination };
  const cached = await getCached('youtube', cacheKey);
  if (cached) return cached;

  try {
    const searchRes = await axios.get(`${YT_BASE}/search`, {
      params: {
        key: apiKey,
        q: `${destination} travel vlog`,
        part: 'snippet',
        type: 'video',
        maxResults: 6,
        order: 'relevance',
        videoDuration: 'medium',
        relevanceLanguage: 'en'
      },
      timeout: 8000
    });

    const items = searchRes.data.items || [];
    if (items.length === 0) return { available: true, vlogs: [] };

    // Fetch view counts in a second call
    const ids = items.map(i => i.id.videoId).join(',');
    const statsRes = await axios.get(`${YT_BASE}/videos`, {
      params: { key: apiKey, id: ids, part: 'statistics' },
      timeout: 8000
    });

    const statsMap = {};
    for (const item of statsRes.data.items || []) {
      statsMap[item.id] = item.statistics;
    }

    const vlogs = items.map(item => ({
      videoId: item.id.videoId,
      title: item.snippet.title,
      channelTitle: item.snippet.channelTitle,
      thumbnailUrl: item.snippet.thumbnails.medium.url,
      publishedAt: item.snippet.publishedAt,
      viewCount: statsMap[item.id.videoId]?.viewCount || '0'
    }));

    const result = { available: true, vlogs };
    await setCache('youtube', cacheKey, result, 86400);
    return result;
  } catch (err) {
    console.error('[YouTubeService]', err.message);
    return { available: false, reason: err.message, vlogs: [] };
  }
}

module.exports = { searchTravelVlogs };
