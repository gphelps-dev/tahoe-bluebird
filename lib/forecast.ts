import { buildDays, scenarios, snowTotal, type Day, type Range, type Scenario, type Skill } from './engine.ts';
import { PLACES } from './places.ts';
import { addDays, FORECAST_DAYS, ymd, type Ensemble } from './sources.ts';

export type PlaceForecast = { id: string; days: Day[]; snow3: Range; snow7: Range; scenarios: Scenario[] };
export type Forecasts = { at: string; places: PlaceForecast[] };

export function isCurrentForecast(f: Forecasts | null, now: number): f is Forecasts {
  if (!f || !(now - Date.parse(f.at) < 18 * 3600e3) || !Array.isArray(f.places) || f.places.length !== PLACES.length) return false;
  const today = ymd(new Date(now)), dates = Array.from({ length: FORECAST_DAYS }, (_, i) => addDays(today, i));
  return f.places.every((p, i) => p?.id === PLACES[i].id && Array.isArray(p.days) && p.days.length === dates.length
    && p.days.every((d, j) => d?.date === dates[j] && d.runs > 0 && Number.isFinite(d.pSnow1)));
}

export function blendForecasts(ens: Ensemble[], skill: Skill, now: number): Forecasts {
  if (ens.length !== PLACES.length) throw new Error('Weather source did not return every forecast location');
  const f = { at: new Date(now).toISOString(), places: ens.map(({ dates, members }, i) => ({
    id: PLACES[i].id, days: buildDays(dates, members, skill), snow3: snowTotal(members, 0, 3, skill), snow7: snowTotal(members, 0, 7, skill), scenarios: scenarios(dates, members),
  })) };
  if (!isCurrentForecast(f, now)) throw new Error('Weather source did not return a complete forecast starting today');
  return f;
}
