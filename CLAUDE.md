# MyTravelApp

## Project Overview
A full-stack AI-powered travel itinerary planner branded **WanderKid**. The frontend is a single `index.html` file (light editorial design, Unsplash photography, Google-style search); the backend is a Node.js/Express server with Supabase persistence and multiple real-time travel API integrations.

## Quick Start
```bash
cp .env.example .env        # fill in all API keys + Supabase credentials
npm install
npm run dev                 # nodemon auto-restart on file changes
# Open http://localhost:3000
```

## Tech Stack
- **Frontend**: Pure HTML + CSS + vanilla JS (no framework/bundler), served statically by Express
- **Backend**: Node.js + Express 4
- **Database**: Supabase (PostgreSQL) via `@supabase/supabase-js` — replaces the old JSON file store
- **AI**: Anthropic Claude (`claude-sonnet-4-6`) for day-by-day itinerary generation
- **Font**: Plus Jakarta Sans (Google Fonts)

## File Structure
```
├── server.js               ← Express entry point, mounts all routes
├── index.html              ← Full frontend (markup, CSS, JS) — WanderKid UI
├── package.json
├── .env                    ← API keys + Supabase creds (never commit)
├── .env.example            ← Key template
├── db/
│   └── database.js         ← Supabase client, initDb(), getCached(), setCache(), CRUD — all async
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

## Environment Variables (.env)
| Variable                   | Service                | Notes                                            |
|----------------------------|------------------------|--------------------------------------------------|
| `ANTHROPIC_API_KEY`        | Claude AI (required)   | console.anthropic.com                            |
| `SUPABASE_URL`             | Supabase (required)    | Project Settings → API → Project URL            |
| `SUPABASE_SERVICE_ROLE_KEY`| Supabase (required)    | Project Settings → API → service_role key        |
| `YOUTUBE_API_KEY`          | YouTube vlogs          | Google Cloud Console → YouTube Data API v3       |
| `GOOGLE_PLACES_API_KEY`    | Places + autocomplete  | Google Cloud Console → Places API               |
| `OPENWEATHERMAP_API_KEY`   | Weather forecast       | openweathermap.org/api                           |
| `RAPIDAPI_KEY`             | Booking.com hotels     | RapidAPI → booking-com                           |
| `VIATOR_API_KEY`           | Tours & activities     | partner.viator.com                               |

**MakeMyTrip & Trivago** have no public APIs — the app provides direct search links only.

## Supabase Database Schema
Run once in the Supabase SQL Editor to create tables:

```sql
CREATE TABLE itineraries (
  id BIGSERIAL PRIMARY KEY,
  destination TEXT NOT NULL,
  start_date TEXT NOT NULL,
  duration INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  response_json JSONB
);

CREATE TABLE api_cache (
  cache_key TEXT PRIMARY KEY,   -- SHA-256 of service + sorted params
  service TEXT NOT NULL,
  data_json JSONB,
  cached_at TIMESTAMPTZ DEFAULT NOW(),
  ttl_seconds INTEGER NOT NULL
);
```

Cache TTLs: Wikipedia/YouTube 24h · Weather 1h · Booking.com/Viator 30min

## Main API Endpoint
`POST /api/itinerary/plan`
```json
{ "destination": "Kyoto, Japan", "startDate": "2026-06-10", "duration": 7 }
```
Fires all services with `Promise.allSettled` (failures degrade gracefully), calls Claude, saves to Supabase, returns full payload including itinerary days, hotels, activities, vlogs, weather, and partner links.

**Important**: All `db/database.js` functions are async — always `await` them in routes and services.

## Frontend Architecture (index.html)
**Design**: Light editorial theme inspired by The Points Guy + Google Flights.
- Full-screen hero with Unsplash travel photo + dark overlay
- Google Flights-style floating search card (destination / date / duration)
- Destination grid with real Unsplash photos, travel style filter pills (Solo, Couples, Family, Adventure, Beach, Luxury)
- "How it works" features strip
- Results section: dark navy header + tabbed panels (Itinerary / Hotels / Activities / Vlogs / Weather)

**Key JS functions**:
- `init()` — wires all event listeners on DOMContentLoaded
- `handlePlanClick()` — validates inputs, calls backend, shows loading overlay
- `renderAll(data)` — calls all tab renderers, reveals results section
- `renderItineraryTab / renderHotelsTab / renderActivitiesTab / renderVlogsTab / renderWeatherTab`
- `switchTab(name)` — toggles tab visibility
- `filterStyle(el, style)` — filters destination cards by travel style pill
- `fetchAc(q)` — debounced autocomplete calling `/api/destinations/autocomplete`

**Key HTML IDs** (do not rename — referenced by JS):
`destination-input`, `start-date-input`, `duration-select`, `plan-btn`,
`autocomplete-dropdown`, `loading-overlay`, `loading-message`,
`results-section`, `results-heading`, `results-meta`,
`service-warnings`, `tab-itinerary`, `tab-hotels`, `tab-activities`, `tab-vlogs`, `tab-weather`


## Design System (CSS variables in `:root`)
- `--navy: #0c1b33` · `--red: #e63946` · `--gold: #f59e0b` · `--teal: #0891b2`
- `--bg: #ffffff` · `--bg2: #f8fafc` · `--bg3: #f1f5f9`
- `--text: #0f172a` · `--muted: #64748b` · `--border: #e2e8f0`
- Font: `Plus Jakarta Sans` (Google Fonts)

## Known Constraints
- Weather forecast limited to 5 days (OpenWeatherMap free tier)
- Booking.com requires RapidAPI subscription — gracefully degrades if key is missing
- All service failures are caught individually; the itinerary is always generated even if external services fail
- `response_json` in Supabase stores the full API response as JSONB — no separate columns for nested data

## Must Follow
- Do not use names that are already present in Google, be innovative
- Think before you answer do not hallucinate.
- Always ask question until your completely clear, Don't jump into solution space/coding until I ask.
- Always capture the current session into claude.md before exit
