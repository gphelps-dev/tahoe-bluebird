import { unstable_cache } from 'next/cache';
import type { Briefing } from './agent.ts';
import { buildDays, scenarios, snowTotal, type Day, type Range, type Scenario } from './engine.ts';
import { PLACES } from './places.ts';
import bundled from './skill.json';
import type { SkillFile } from './skill.ts';
import { fetchAlerts, fetchDiscussion, fetchEnsembles, fetchGround, fetchHourly, fetchNews, fetchOni, fetchSnowpack, type Block } from './sources.ts';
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
export const getForecasts = unstable_cache(async (): Promise<Forecasts> => {
  const stored = await readJson<Forecasts>('forecast');
  const fits = stored?.places.map((p) => p.id).join() === PLACES.map((p) => p.id).join() && stored?.places[0].days[0].pSnow1 != null;
  if (stored && fits && age(stored) < 3 * 3600e3) return stored;
  try { return await computeForecasts(); } catch (e) { if (stored && fits && age(stored) < 18 * 3600e3) return stored; throw e; }
}, ['forecasts-4'], { revalidate: 900, tags: ['forecast'] });
const hourly = unstable_cache(fetchHourly, ['hourly-3'], { revalidate: 3600 });
const ground = unstable_cache(fetchGround, ['ground-2'], { revalidate: 600 });
const alerts = unstable_cache(fetchAlerts, ['alerts-3'], { revalidate: 300 });
const discussion = unstable_cache(fetchDiscussion, ['afd-1'], { revalidate: 1800 });
const snowpack = unstable_cache(fetchSnowpack, ['snow-1'], { revalidate: 7200 });
const roads = unstable_cache(fetchRoads, ['roads-2'], { revalidate: 300 });
const news = unstable_cache(fetchNews, ['news-1'], { revalidate: 3600 });
const oni = unstable_cache(fetchOni, ['oni-1'], { revalidate: 86400 });
export const getBriefing = unstable_cache(() => readJson<Briefing>('briefing'), ['briefing-1'], { revalidate: 900, tags: ['briefing'] });

const soft = <T,>(p: Promise<T>, name: string): Promise<T | null> => p.catch((e) => { console.error('source down', name, e?.message); return null; });
/** The forecast is required; everything else degrades to null and the page says so. */
export async function getSite() {
  const [f, h, g, a, d, s, n, w, rd, sk] = await Promise.all([getForecasts(), soft(hourly(), 'hourly'), soft(ground(), 'ground'), soft(alerts(), 'alerts'), soft(discussion(), 'discussion'), soft(snowpack(), 'snowpack'), soft(oni(), 'oni'), soft(news(), 'news'), soft(roads(), 'roads'), getSkill()]);
  return { ...f, hourly: h as Block[][] | null, ground: g ?? [], alerts: a, discussion: d, snowpack: s, oni: n, news: w, roads: rd, accuracy: sk };
}
export type Site = Awaited<ReturnType<typeof getSite>>;
/** The Driving page needs only roads and the next 48 hours, so it works even when the snow forecast is down. */
export const getDrive = async () => { const [rd, h, f] = await Promise.all([soft(roads(), 'roads'), soft(hourly(), 'hourly'), soft(getForecasts(), 'forecast')]); return { roads: rd, hourly: h as Block[][] | null, places: f?.places ?? null }; };
