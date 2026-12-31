import { unstable_cache } from 'next/cache';
import type { Briefing } from './agent.ts';
import { buildDays, scenarios, snowTotal, type Day, type Range, type Scenario } from './engine.ts';
import { PLACES } from './places.ts';
import bundled from './skill.json';
import type { SkillFile } from './skill.ts';
import { fetchAlerts, fetchDiscussion, fetchEnsembles, fetchGround, fetchHourly, fetchNews, fetchOni, fetchSnowpack, ymd, type Block } from './sources.ts';
import { fetchOfficial } from './official.ts';
import { fetchRoads } from './roads.ts';
import { readJson } from './store.ts';

export type PlaceForecast = { id: string; days: Day[]; snow3: Range; snow7: Range; scenarios: Scenario[] };
export const getSkill = unstable_cache(async () => (await readJson<SkillFile>('skill')) ?? (bundled as unknown as SkillFile), ['skill'], { revalidate: 21600, tags: ['skill'] });
export type Forecasts = { at: string; places: PlaceForecast[] };
export async function computeForecasts(): Promise<Forecasts> {
  const [ens, sk] = await Promise.all([fetchEnsembles(), getSkill()]);
  return { at: new Date().toISOString(), places: ens.map((e, i) => ({ id: PLACES[i].id, days: buildDays(e.dates, e.members, sk.skill), snow3: snowTotal(e.members, 0, 3, sk.skill), snow7: snowTotal(e.members, 0, 7, sk.skill), scenarios: scenarios(e.dates, e.members) })) };
}
const age = (f: Forecasts | null) => (f ? Date.now() - Date.parse(f.at) : Infinity);
/** The hourly job stores the forecast. Pages read that copy, and only fetch live if it is missing or old. */
const cachedForecasts = unstable_cache(async (): Promise<Forecasts> => {
  const stored = await readJson<Forecasts>('forecast');
  const fits = stored?.places.map((p) => p.id).join() === PLACES.map((p) => p.id).join() && stored?.places[0].days[0].pSnow1 != null;
  const today = stored?.places[0].days[0].date === ymd(new Date()); // after midnight, yesterday's copy would put the wrong day first
  if (stored && fits && today && age(stored) < 3 * 3600e3) return stored;
  try { return await computeForecasts(); } catch (e) { if (stored && fits && age(stored) < 18 * 3600e3) return stored; throw e; }
}, ['forecasts-5'], { revalidate: 900, tags: ['forecast'] });
/** Days that have already passed are never shown as part of the forecast. */
export const getForecasts = async (): Promise<Forecasts> => { const f = await cachedForecasts(); return f.places[0].days[0].date < ymd(new Date()) ? computeForecasts().catch(() => { if (age(f) < 18 * 3600e3) return f; throw new Error('forecast too old'); }) : f; };
/** The cache hands back an old copy while it refreshes, and keeps it if the source is down. Past `max` minutes we refuse it: fetch again, or say it is missing. */
const live = <T,>(fn: () => Promise<T>, key: string, revalidate: number, max: number) => { const get = unstable_cache(async () => ({ at: Date.now(), v: await fn() }), [key], { revalidate }); return async (): Promise<T> => { const x = await get(); return Date.now() - x.at < max * 6e4 ? x.v : fn(); }; };
const hourly = live(fetchHourly, 'hourly-4', 3600, 150);
const official = live(fetchOfficial, 'official-1', 3600, 150);
const ground = live(fetchGround, 'ground-3', 600, 30);
const alerts = live(fetchAlerts, 'alerts-4', 300, 20);
const discussion = live(fetchDiscussion, 'afd-2', 1800, 180);
const snowpack = live(fetchSnowpack, 'snow-2', 7200, 1440);
const roads = live(fetchRoads, 'roads-3', 300, 20);
const news = live(fetchNews, 'news-2', 3600, 180);
const oni = unstable_cache(fetchOni, ['oni-1'], { revalidate: 86400 });
export const getBriefing = unstable_cache(() => readJson<Briefing>('briefing'), ['briefing-1'], { revalidate: 900, tags: ['briefing'] });

const soft = <T,>(p: Promise<T>, name: string): Promise<T | null> => p.catch((e) => { console.error('source down', name, e?.message); return null; });
/** The forecast is required; everything else degrades to null and the page says so. */
export async function getSite() {
  const [f, h, g, a, d, s, n, w, rd, sk, of] = await Promise.all([getForecasts(), soft(hourly(), 'hourly'), soft(ground(), 'ground'), soft(alerts(), 'alerts'), soft(discussion(), 'discussion'), soft(snowpack(), 'snowpack'), soft(oni(), 'oni'), soft(news(), 'news'), soft(roads(), 'roads'), getSkill(), soft(official(), 'official')]);
  return { ...f, official: of, hourly: h as Block[][] | null, ground: g ?? [], alerts: a, discussion: d, snowpack: s, oni: n, news: w, roads: rd, accuracy: sk };
}
export type Site = Awaited<ReturnType<typeof getSite>>;
/** The Driving page needs only roads and the next 48 hours, so it works even when the snow forecast is down. */
export const getDrive = async () => { const [rd, h, f, a, of] = await Promise.all([soft(roads(), 'roads'), soft(hourly(), 'hourly'), soft(getForecasts(), 'forecast'), soft(alerts(), 'alerts'), soft(official(), 'official')]); return { official: of, alerts: a, roads: rd, hourly: h as Block[][] | null, places: f?.places ?? null }; };
