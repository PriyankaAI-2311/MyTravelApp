# MyTravelApp

## Project Overview
A full-stack AI-powered travel itinerary planner. The frontend is a single `index.html` file; the backend is a Node.js/Express server with SQLite persistence and multiple travel API integrations.

## Quick Start
```bash
cp .env.example .env        # fill in your API keys
npm install
npm start                   # or: npm run dev (requires nodemon)
# Open http://localhost:3000
```

## Tech Stack
- **Frontend**: Pure HTML + CSS + vanilla JS (no framework/bundler), served statically by Express
- **Backend**: Node.js + Express 4
- **Database**: SQLite via `better-sqlite3` → `travel.db`
- **AI**: Anthropic Claude (`claude-sonnet-4-6`) for day-by-day itinerary generation

## File Structure
```
├── server.js               ← Express entry point
├── index.html              ← Full frontend (markup, CSS, JS)
├── package.json
├── .env                    ← API keys (never commit)
├── .env.example            ← Key template
├── travel.db               ← SQLite database (auto-created on first run)
├── db/
│   └── database.js         ← DB singleton, initDb(), cache helpers, CRUD
├── middleware/
│   ├── errorHandler.js     ← Global Express error handler
│   └── validate.js         ← Request body validation
├── routes/
│   ├── itinerary.js        ← POST /api/itinerary/plan  (main orchestration)
│   │                          GET  /api/itinerary
│   │                          GET  /api/itinerary/:id
│   ├── hotels.js           ← GET  /api/hotels
│   ├── activities.js       ← GET  /api/activities
│   ├── vlogs.js            ← GET  /api/vlogs
│   ├── weather.js          ← GET  /api/weather
│   └── destinations.js     ← GET  /api/destinations/autocomplete
└── services/
    ├── claudeService.js    ← Anthropic SDK, itinerary generation + JSON retry
    ├── youtubeService.js   ← YouTube Data API v3
    ├── placesService.js    ← Google Places API (text search + autocomplete)
    ├── bookingService.js   ← Booking.com via RapidAPI
    ├── viatorService.js    ← Viator Partner API
    ├── weatherService.js   ← OpenWeatherMap (geocode → 5-day forecast)
    └── wikipediaService.js ← Wikipedia REST API (free, no key needed)
```

## API Keys Required
| Key                        | Service              | Where to get                                         |
|----------------------------|----------------------|------------------------------------------------------|
| `ANTHROPIC_API_KEY`        | Claude AI (required) | https://console.anthropic.com/                       |
| `YOUTUBE_API_KEY`          | YouTube vlogs        | Google Cloud Console → YouTube Data API v3           |
| `GOOGLE_PLACES_API_KEY`    | Places + autocomplete| Google Cloud Console → Places API                   |
| `OPENWEATHERMAP_API_KEY`   | Weather forecast     | https://openweathermap.org/api                       |
| `RAPIDAPI_KEY`             | Booking.com hotels   | https://rapidapi.com/booking-com/api/booking-com     |
| `VIATOR_API_KEY`           | Tours & activities   | https://www.partner.viator.com/                      |

**MakeMyTrip & Trivago** have no public APIs — the app provides direct search links to both.

## Main Endpoint
`POST /api/itinerary/plan`
```json
{ "destination": "Kyoto, Japan", "startDate": "2026-06-10", "duration": 7 }
```
Fires all services with `Promise.allSettled` (failures degrade gracefully), calls Claude, saves to SQLite, returns full payload including itinerary days, hotels, activities, vlogs, weather, and partner links.

## Database Schema
- `itineraries` — id, destination, start_date, duration, created_at, response_json
- `api_cache` — cache_key (SHA-256), service, data_json, cached_at, ttl_seconds

Cache TTLs: Wikipedia/YouTube 24h · Weather 1h · Booking.com/Viator 30min

## Design System (CSS variables in `:root`)
- `--horizon: #f39c12` · `--sand: #f5c842` · `--water: #1abc9c`
- `--accent: #e67e22` · `--card-bg: rgba(255,255,255,0.08)`
- Dark background: `#0d1b2a`

## Frontend JavaScript Architecture (in index.html `<script>`)
- `init()` — wires all event listeners on DOMContentLoaded
- `handlePlanClick()` → `planItinerary()` — calls backend, shows loading, renders results
- `renderAll(data)` — calls all tab renderers, reveals results section
- `renderItineraryTab / renderHotelsTab / renderActivitiesTab / renderVlogsTab / renderWeatherTab`
- `switchTab(name)` — toggles tab visibility
- `fetchAc(q)` — debounced autocomplete calling `/api/destinations/autocomplete`
