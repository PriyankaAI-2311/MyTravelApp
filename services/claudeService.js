const Anthropic = require('@anthropic-ai/sdk');

const SYSTEM_PROMPT = `You are an expert travel planner. Generate a detailed, day-by-day travel itinerary.
You will be given destination info, real attractions, activities, and weather data.
You MUST respond with a valid JSON array only — no prose, no markdown fences, no extra text.
Each element represents one day and must match this exact structure:
{
  "day": <number>,
  "date": "<YYYY-MM-DD>",
  "title": "<short evocative title for the day>",
  "description": "<2-3 sentence narrative>",
  "places": ["<place 1>", "<place 2>"],
  "meals": { "breakfast": "<suggestion or null>", "lunch": "<suggestion or null>", "dinner": "<suggestion or null>" },
  "tips": "<one practical traveller tip>"
}`;

async function generateItinerary({ destination, startDate, duration, destinationInfo, places, activities, weather }) {
  if (!process.env.ANTHROPIC_API_KEY) {
    const err = new Error('ANTHROPIC_API_KEY is required for itinerary generation');
    err.type = 'SERVICE_ERROR';
    throw err;
  }

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const weatherSummary =
    (weather?.forecast || [])
      .filter(d => d.tempMin !== undefined)
      .slice(0, 5)
      .map(d => `${d.date}: ${d.condition}, ${d.tempMin}–${d.tempMax}°C`)
      .join('\n') || 'Weather forecast unavailable';

  const topPlaces = (places?.places || [])
    .slice(0, 8)
    .map(p => `- ${p.name}${p.rating ? ` (rated ${p.rating}/5)` : ''}`)
    .join('\n') || 'No specific places data available';

  const topActivities = (activities?.activities || [])
    .slice(0, 6)
    .map(a => `- ${a.title}: ${(a.description || '').slice(0, 120)}`)
    .join('\n') || 'No specific activities data available';

  const userMessage = `Plan a ${duration}-day itinerary for ${destination} starting on ${startDate}.

DESTINATION CONTEXT (Wikipedia):
${(destinationInfo?.extract || '').slice(0, 600)}

WEATHER FORECAST:
${weatherSummary}

TOP ATTRACTIONS (Google Places):
${topPlaces}

AVAILABLE ACTIVITIES (Viator):
${topActivities}

REQUIREMENTS:
- Day 1 must include arrival and check-in
- Day ${duration} must include departure logistics
- Distribute activities evenly; avoid front-loading
- Mention weather considerations where relevant
- meals fields can be null if not applicable
- Respond ONLY with the JSON array. No additional text.`;

  async function callClaude(messages) {
    const res = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages
    });
    return res.content[0].text.trim();
  }

  function parseJson(text) {
    const cleaned = text.replace(/^```(?:json)?\n?/i, '').replace(/\n?```$/i, '').trim();
    return JSON.parse(cleaned);
  }

  const firstText = await callClaude([{ role: 'user', content: userMessage }]);

  try {
    return parseJson(firstText);
  } catch {
    // Retry once with a correction prompt
    const retryText = await callClaude([
      { role: 'user', content: userMessage },
      { role: 'assistant', content: firstText },
      {
        role: 'user',
        content: 'The JSON you returned is invalid. Return ONLY a valid JSON array, nothing else.'
      }
    ]);
    return parseJson(retryText);
  }
}

module.exports = { generateItinerary };
