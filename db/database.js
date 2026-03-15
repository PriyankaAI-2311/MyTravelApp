const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DB_PATH = path.join(__dirname, '..', 'travel-data.json');

function loadData() {
  if (!fs.existsSync(DB_PATH)) return { itineraries: [], cache: {} };
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch {
    return { itineraries: [], cache: {} };
  }
}

function saveData(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

function initDb() {
  if (!fs.existsSync(DB_PATH)) saveData({ itineraries: [], cache: {} });
  console.log('Data store initialized at', DB_PATH);
}

function sortObject(obj) {
  if (typeof obj !== 'object' || obj === null) return obj;
  return Object.keys(obj).sort().reduce((acc, key) => {
    acc[key] = sortObject(obj[key]);
    return acc;
  }, {});
}

function cacheKey(service, params) {
  return crypto
    .createHash('sha256')
    .update(service + JSON.stringify(sortObject(params)))
    .digest('hex');
}

function getCached(service, params) {
  const data = loadData();
  const key = cacheKey(service, params);
  const entry = data.cache[key];
  if (!entry) return null;

  if (Date.now() - new Date(entry.cachedAt).getTime() > entry.ttlSeconds * 1000) {
    delete data.cache[key];
    saveData(data);
    return null;
  }
  return entry.data;
}

function setCache(service, params, cacheData, ttlSeconds = 3600) {
  const data = loadData();
  const key = cacheKey(service, params);
  data.cache[key] = { service, data: cacheData, cachedAt: new Date().toISOString(), ttlSeconds };
  saveData(data);
}

function saveItinerary(destination, startDate, duration, responseJson) {
  const data = loadData();
  const id = data.itineraries.length > 0
    ? Math.max(...data.itineraries.map(i => i.id)) + 1
    : 1;
  data.itineraries.push({
    id,
    destination,
    start_date: startDate,
    duration,
    created_at: new Date().toISOString(),
    response_json: responseJson
  });
  saveData(data);
  return id;
}

function getItinerary(id) {
  const data = loadData();
  return data.itineraries.find(i => i.id === id) || null;
}

function listItineraries(limit = 20) {
  const data = loadData();
  return data.itineraries
    .slice()
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, limit)
    .map(({ id, destination, start_date, duration, created_at }) => ({
      id, destination, start_date, duration, created_at
    }));
}

module.exports = { initDb, getCached, setCache, saveItinerary, getItinerary, listItineraries };
