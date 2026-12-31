# Tahoe Bluebird

Lake Tahoe and Reno forecasts from four model families, weighted by how accurate each has been at six Tahoe mountain sensors.

- `lib/engine.ts` forecast maths (tested), `lib/skill.ts` accuracy backtest, `lib/sources.ts` data feeds
- `lib/agent.ts` the AI forecaster (daily briefing) and the visitor assistant. Change models at the top.
- `lib/limit.ts` daily question limit per visitor
- `app/api/refresh` hourly private job: fetches the forecast, rescores models daily, writes a briefing when needed

Forecast and driving pages render dynamically so live-source fallbacks cannot fail static regeneration and leave an old page on screen. `lib/data.ts` still caches individual sources, and the hourly job still updates the stored forecast. Automatic page refresh and Update now read the latest available data; they do not force a new forecast or AI briefing.

The forecast must start on the current Pacific date and have weather data for every place and day. If a refresh fails, the site can keep the last valid forecast for today. Road summaries can show closures and chain controls from live Caltrans feeds even when the detailed road reports are unavailable; a missing report is not an all-clear.

```bash
npm install
vercel env pull   # data store and AI access
npm run dev       # http://localhost:3210
npm test
```

Needs Node 22 or later. AI spend is capped by a monthly AI Gateway budget on the Vercel project. Open-Meteo's free API is for non-commercial use, so adding ads or subscriptions needs a paid plan there.
