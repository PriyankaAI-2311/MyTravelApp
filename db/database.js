const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

function initDb() {
  console.log('Supabase client initialized:', process.env.SUPABASE_URL);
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

async function getCached(service, params) {
  const key = cacheKey(service, params);
  const { data, error } = await supabase
    .from('api_cache')
    .select('data_json, cached_at, ttl_seconds')
    .eq('cache_key', key)
    .single();

  if (error || !data) return null;

  const age = Date.now() - new Date(data.cached_at).getTime();
  if (age > data.ttl_seconds * 1000) {
    await supabase.from('api_cache').delete().eq('cache_key', key);
    return null;
  }

  return data.data_json;
}

async function setCache(service, params, cacheData, ttlSeconds = 3600) {
  const key = cacheKey(service, params);
  await supabase.from('api_cache').upsert({
    cache_key: key,
    service,
    data_json: cacheData,
    cached_at: new Date().toISOString(),
    ttl_seconds: ttlSeconds
  });
}

async function saveItinerary(destination, startDate, duration, responseJson) {
  const { data, error } = await supabase
    .from('itineraries')
    .insert({
      destination,
      start_date: startDate,
      duration,
      response_json: responseJson
    })
    .select('id')
    .single();

  if (error) throw error;
  return data.id;
}

async function getItinerary(id) {
  const { data, error } = await supabase
    .from('itineraries')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !data) return null;
  return data;
}

async function listItineraries(limit = 20) {
  const { data, error } = await supabase
    .from('itineraries')
    .select('id, destination, start_date, duration, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data || [];
}

module.exports = { initDb, getCached, setCache, saveItinerary, getItinerary, listItineraries };
