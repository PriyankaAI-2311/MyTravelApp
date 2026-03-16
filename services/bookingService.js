const axios = require('axios');
const { getCached, setCache } = require('../db/database');

const BOOKING_BASE = 'https://booking-com.p.rapidapi.com/v1';

function nights(checkIn, checkOut) {
  return Math.max(1, Math.round((new Date(checkOut) - new Date(checkIn)) / 86400000));
}

async function searchHotels(destination, checkIn, checkOut, guests = 2) {
  const apiKey = process.env.RAPIDAPI_KEY;
  if (!apiKey) {
    return {
      available: false,
      reason: 'Booking.com integration not configured — add RAPIDAPI_KEY to .env',
      hotels: []
    };
  }

  const cacheKey = { destination, checkIn, checkOut, guests };
  const cached = await getCached('booking', cacheKey);
  if (cached) return cached;

  const headers = {
    'X-RapidAPI-Key': apiKey,
    'X-RapidAPI-Host': 'booking-com.p.rapidapi.com'
  };

  try {
    // Step 1: Resolve destination ID
    const locRes = await axios.get(`${BOOKING_BASE}/hotels/locations`, {
      headers,
      params: { name: destination, locale: 'en-gb' },
      timeout: 8000
    });

    const locations = locRes.data || [];
    if (locations.length === 0) return { available: true, hotels: [] };

    const dest = locations[0];

    // Step 2: Search hotels
    const searchRes = await axios.get(`${BOOKING_BASE}/hotels/search`, {
      headers,
      params: {
        dest_id: dest.dest_id,
        dest_type: dest.dest_type,
        checkin_date: checkIn,
        checkout_date: checkOut,
        adults_number: guests,
        room_number: 1,
        order_by: 'popularity',
        filter_by_currency: 'USD',
        locale: 'en-gb',
        units: 'metric',
        page_number: 0
      },
      timeout: 12000
    });

    const numNights = nights(checkIn, checkOut);
    const hotels = (searchRes.data.result || []).slice(0, 8).map(h => ({
      hotelId: String(h.hotel_id),
      name: h.hotel_name,
      stars: h.class || 0,
      pricePerNight: h.min_total_price ? Math.round(h.min_total_price / numNights) : null,
      currency: 'USD',
      thumbnailUrl: h.main_photo_url || null,
      bookingUrl: h.url || `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(destination)}`,
      reviewScore: h.review_score || null,
      reviewCount: h.review_nr || 0,
      city: h.city || destination
    }));

    const result = { available: true, hotels };
    await setCache('booking', cacheKey, result, 1800);
    return result;
  } catch (err) {
    console.error('[BookingService]', err.message);
    return { available: false, reason: err.message, hotels: [] };
  }
}

module.exports = { searchHotels };
