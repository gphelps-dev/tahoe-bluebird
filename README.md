# Tahoe Bluebird

Lake Tahoe and Reno forecasts from four model families, weighted by how accurate each has been at six Tahoe mountain sensors.

- `lib/engine.ts` forecast maths (tested), `lib/skill.ts` accuracy backtest, `lib/sources.ts` data feeds
- `lib/agent.ts` the AI forecaster (daily briefing) and the visitor assistant. Change models at the top.
- `lib/limit.ts` three questions per visitor per day
- `app/api/refresh` hourly private job: fetches the forecast, rescores models daily, writes a briefing when needed

```bash
npm install
vercel env pull   # data store and AI access
npm run dev       # http://localhost:3210
npm test
```

Needs Node 22 or later. AI spend is capped by a monthly AI Gateway budget on the Vercel project. Open-Meteo's free API is for non-commercial use, so adding ads or subscriptions needs a paid plan there.
