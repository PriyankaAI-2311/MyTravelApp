const axios = require('axios');
const { getCached, setCache } = require('../db/database');

async function getWeatherForecast(destination, startDate, days = 7) {
  const apiKey = process.env.OPENWEATHERMAP_API_KEY;
  if (!apiKey) {
    return { available: false, reason: 'OpenWeatherMap API key not configured', forecast: [] };
  }

  const cacheKey = { destination, startDate };
  const cached = await getCached('weather', cacheKey);
  if (cached) return cached;

  try {
    // Geocode the destination
    const geoRes = await axios.get('https://api.openweathermap.org/geo/1.0/direct', {
      params: { q: destination, limit: 1, appid: apiKey },
      timeout: 8000
    });

    if (!geoRes.data || geoRes.data.length === 0) {
      return { available: false, reason: 'Location not found', forecast: [] };
    }

    const { lat, lon } = geoRes.data[0];

    const forecastRes = await axios.get('https://api.openweathermap.org/data/2.5/forecast', {
      params: { lat, lon, appid: apiKey, units: 'metric', cnt: 40 },
      timeout: 8000
    });

    // Aggregate 3-hour intervals into daily summaries
    const dailyMap = {};
    for (const item of forecastRes.data.list) {
      const date = item.dt_txt.split(' ')[0];
      if (!dailyMap[date]) dailyMap[date] = { temps: [], conditions: [], icons: [] };
      dailyMap[date].temps.push(item.main.temp_min, item.main.temp_max);
      dailyMap[date].conditions.push(item.weather[0].description);
      dailyMap[date].icons.push(item.weather[0].icon);
    }

    const startDateObj = new Date(startDate);
    const forecast = [];

    for (let i = 0; i < days; i++) {
      const d = new Date(startDateObj);
      d.setDate(d.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];

      if (dailyMap[dateStr]) {
        const temps = dailyMap[dateStr].temps;
        const midIdx = Math.floor(dailyMap[dateStr].conditions.length / 2);
        forecast.push({
          date: dateStr,
          tempMin: Math.round(Math.min(...temps)),
          tempMax: Math.round(Math.max(...temps)),
          condition: dailyMap[dateStr].conditions[midIdx],
          icon: dailyMap[dateStr].icons[0]
        });
      } else {
        forecast.push({
          date: dateStr,
          forecast: 'unavailable',
          reason: 'Beyond 5-day free tier forecast window'
        });
      }
    }

    const result = { available: true, forecast };
    await setCache('weather', cacheKey, result, 3600);
    return result;
  } catch (err) {
    console.error('[WeatherService]', err.message);
    return { available: false, reason: err.message, forecast: [] };
  }
}

module.exports = { getWeatherForecast };
