require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');

const { initDb } = require('./db/database');
const errorHandler = require('./middleware/errorHandler');
const itineraryRoutes = require('./routes/itinerary');
const hotelRoutes = require('./routes/hotels');
const activityRoutes = require('./routes/activities');
const vlogRoutes = require('./routes/vlogs');
const weatherRoutes = require('./routes/weather');
const destinationRoutes = require('./routes/destinations');

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(cors({ origin: process.env.ALLOWED_ORIGIN || '*' }));
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// ── API Routes ──────────────────────────────────────────────────────────────
app.use('/api/itinerary',   itineraryRoutes);
app.use('/api/hotels',      hotelRoutes);
app.use('/api/activities',  activityRoutes);
app.use('/api/vlogs',       vlogRoutes);
app.use('/api/weather',     weatherRoutes);
app.use('/api/destinations', destinationRoutes);

// ── Serve frontend ───────────────────────────────────────────────────────────
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));

// ── Global error handler (must be last) ─────────────────────────────────────
app.use(errorHandler);

// ── Start ────────────────────────────────────────────────────────────────────
initDb();
app.listen(PORT, () => {
  console.log(`\n🌍 MyTravelApp running at http://localhost:${PORT}\n`);
  console.log('API Keys status:');
  console.log(`  ANTHROPIC_API_KEY      : ${process.env.ANTHROPIC_API_KEY      ? '✓ configured' : '✗ MISSING (required)'}`);
  console.log(`  YOUTUBE_API_KEY        : ${process.env.YOUTUBE_API_KEY        ? '✓ configured' : '✗ not set  (vlogs disabled)'}`);
  console.log(`  GOOGLE_PLACES_API_KEY  : ${process.env.GOOGLE_PLACES_API_KEY  ? '✓ configured' : '✗ not set  (places/autocomplete disabled)'}`);
  console.log(`  OPENWEATHERMAP_API_KEY : ${process.env.OPENWEATHERMAP_API_KEY ? '✓ configured' : '✗ not set  (weather disabled)'}`);
  console.log(`  RAPIDAPI_KEY           : ${process.env.RAPIDAPI_KEY           ? '✓ configured' : '✗ not set  (Booking.com hotels disabled)'}`);
  console.log(`  VIATOR_API_KEY         : ${process.env.VIATOR_API_KEY         ? '✓ configured' : '✗ not set  (Viator activities disabled)'}`);
  console.log('');
});
