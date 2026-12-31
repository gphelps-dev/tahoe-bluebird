import { unstable_cache } from 'next/cache';
import type { Briefing } from './agent.ts';
import { blendForecasts, isCurrentForecast, type Forecasts } from './forecast.ts';
import bundled from './skill.json';
import type { SkillFile } from './skill.ts';
import { fetchAlerts, fetchDiscussion, fetchEnsembles, fetchGround, fetchHourly, fetchNews, fetchOni, fetchSnowpack, type Block } from './sources.ts';
import { fetchOfficial } from './official.ts';
import { ALL, fetchRoad, restrictionLevel } from './roads.ts';
import { combineRestrictions, merge, onPath, parseCc, parseChp, parseLcs, stamp, type Feed } from './live.ts';
import { readJson } from './store.ts';

export const getSkill = unstable_cache(async () => (await readJson<SkillFile>('skill')) ?? (bundled as unknown as SkillFile), ['skill'], { revalidate: 21600, tags: ['skill'] });
export async function computeForecasts(): Promise<Forecasts> {
  const [ens, sk] = await Promise.all([fetchEnsembles(), getSkill()]);
  return blendForecasts(ens, sk.skill, Date.now());
}
/** The hourly job stores the forecast. Pages read that copy, and only fetch live if it is missing or old. */
const cachedForecasts = unstable_cache(async (): Promise<Forecasts> => {
  const stored = await readJson<Forecasts>('forecast'), now = Date.now();
  if (isCurrentForecast(stored, now) && now - Date.parse(stored.at) < 3 * 3600e3) return stored;
  try { return await computeForecasts(); } catch (e) {
    if (!isCurrentForecast(stored, Date.now())) throw e;
    console.error('forecast source down, using stored forecast', e);
    return stored;
  }
}, ['forecasts-6'], { revalidate: 900, tags: ['forecast'] });
export async function getForecasts(): Promise<Forecasts> {
  const f = await cachedForecasts();
  return isCurrentForecast(f, Date.now()) ? f : computeForecasts();
}
/** The cache hands back an old copy while it refreshes, and keeps it if the source is down. Past `max` minutes we refuse it: fetch again, or say it is missing. */
const live = <T,>(fn: () => Promise<T>, key: string, revalidate: number, max: number) => { const get = unstable_cache(async () => ({ at: Date.now(), v: await fn() }), [key], { revalidate }); return async (): Promise<T> => { const x = await get(); return Date.now() - x.at < max * 6e4 ? x.v : fn(); }; };
const hourly = live(fetchHourly, 'hourly-4', 3600, 150);
const official = live(fetchOfficial, 'official-1', 3600, 150);
const ground = live(fetchGround, 'ground-3', 600, 30);
const alerts = live(fetchAlerts, 'alerts-4', 300, 20);
const discussion = live(fetchDiscussion, 'afd-2', 1800, 180);
const snowpack = live(fetchSnowpack, 'snow-2', 7200, 1440);
/** Each road keeps its own last good report, so one failed request does not blank the others. */
const each = ALL.map((x) => live(() => fetchRoad(x), `road-1-${x.id}`, 300, 45));
const roads = async () => { const r = await Promise.allSettled(each.map((f) => f())); r.forEach((x, i) => x.status === 'rejected' && console.error('source down', 'road', ALL[i].id, x.reason?.message)); return r.map((x) => (x.status === 'fulfilled' ? x.value : null)); };
const old = (t: number) => { if (!(Date.now() - t < 30 * 6e4)) throw new Error('feed is out of date'); };
const grab = async (url: string) => { const r = await fetch(url, { headers: { 'User-Agent': 'tahoe-weather-site' }, cache: 'no-store', signal: AbortSignal.timeout(12_000) }); if (!r.ok) throw new Error(`${r.status}`); return r; };
const caltrans = (key: string) => async (d: string) => { const { data } = await (await grab(`https://cwwp2.dot.ca.gov/data/d${+d}/${key}/${key}StatusD${d}.json`)).json(); old(stamp(data, key)); return data; };
const both = async <T,>(key: string, read: (d: unknown[]) => T) => read((await Promise.all(['03', '10'].map(caltrans(key)))).flat());
const closures = live(() => both('lcs', parseLcs), 'lcs-2', 60, 10), signs = live(() => both('cc', parseCc), 'cc-3', 60, 10);
const chp = live(async () => { const r = await grab('https://media.chp.ca.gov/sa_xml/sa.xml'); old(Date.parse(r.headers.get('last-modified') ?? '')); const t = await r.text(); if (!t.includes('</State>')) throw new Error('incomplete'); return parseChp(t); }, 'chp-1', 60, 10);
async function getCaltrans() {
  const [l, c] = await Promise.all([soft(closures(), 'closures'), soft(signs(), 'chain signs')]);
  return { l, c, restrictions: combineRestrictions(l ?? [], c?.restrictions) };
}
/** What is happening on the roads this minute. Anything that failed is named, so the map never implies all clear. */
export async function getFeed(): Promise<Feed> {
  const [{ l, c, restrictions }, h] = await Promise.all([getCaltrans(), soft(chp(), 'chp')]);
  const events = merge(l ?? [], c?.events ?? [], h ?? []), roads: Feed['roads'] = {};
  for (const road of Object.keys(restrictions)) {
    const level = restrictionLevel(restrictions, road);
    if (level) roads[road] = level;
  }
  return { at: Date.now(), events, chains: (c?.chains ?? []).filter((q) => !events.some((e) => e.kind === 'closed' && e.path && onPath(e.path, q))), roads, restrictions, missing: [!l && 'closure reports', !c && 'chain controls', !h && 'crash reports'].filter((x): x is string => !!x) };
}
const news = live(fetchNews, 'news-2', 3600, 180);
const oni = unstable_cache(fetchOni, ['oni-1'], { revalidate: 86400 });
export const getBriefing = unstable_cache(() => readJson<Briefing>('briefing'), ['briefing-1'], { revalidate: 900, tags: ['briefing'] });

const soft = <T,>(p: Promise<T>, name: string): Promise<T | null> => p.catch((e) => { console.error('source down', name, e?.message); return null; });
/** The forecast is required; everything else degrades to null and the page says so. */
export async function getSite() {
  const [f, h, g, a, d, s, n, w, rd, sk, of, { restrictions }] = await Promise.all([getForecasts(), soft(hourly(), 'hourly'), soft(ground(), 'ground'), soft(alerts(), 'alerts'), soft(discussion(), 'discussion'), soft(snowpack(), 'snowpack'), soft(oni(), 'oni'), soft(news(), 'news'), soft(roads(), 'roads'), getSkill(), soft(official(), 'official'), getCaltrans()]);
  return { ...f, official: of, hourly: h as Block[][] | null, ground: g ?? [], alerts: a, discussion: d, snowpack: s, oni: n, news: w, roads: rd, liveRoads: restrictions, accuracy: sk };
}
export type Site = Awaited<ReturnType<typeof getSite>>;
/** The Driving page needs only roads and the next 48 hours, so it works even when the snow forecast is down. */
export const getDrive = async () => { const [rd, h, f, a, of] = await Promise.all([soft(roads(), 'roads'), soft(hourly(), 'hourly'), soft(getForecasts(), 'forecast'), soft(alerts(), 'alerts'), soft(official(), 'official')]); return { official: of, alerts: a, roads: rd, hourly: h as Block[][] | null, places: f?.places ?? null }; };
