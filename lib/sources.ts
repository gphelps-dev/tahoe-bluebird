import { ZONES } from './zones.ts';
import { PLACES, TZ } from './places.ts';
import type { Alert, Ground, Member, ModelId } from './engine.ts';

const UA = { 'User-Agent': 'tahoe-weather-site', Accept: 'application/geo+json' };
type Init = RequestInit & { next?: { revalidate: number } };
async function json<T>(url: string, init: Init, tries = 2): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { ...init, signal: AbortSignal.timeout(25_000) });
      if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`);
      return (await r.json()) as T;
    } catch (e) { if (i + 1 >= tries) throw e; await new Promise((s) => setTimeout(s, 800)); }
  }
}
type Rec = Record<string, (number | null)[]>;
const ENS: Record<string, ModelId> = { ncep_gefs_seamless: 'gfs', ecmwf_ifs025_ensemble: 'ecmwf', icon_seamless_eps: 'icon', gem_global_ensemble: 'gem' };
export type Ensemble = { dates: string[]; members: Member[] };
export const FORECAST_DAYS = 14;

export function parseEnsemble(daily: Rec & { time: unknown }): Ensemble {
  const dates = daily.time as unknown as string[];
  const by = new Map<string, Member>();
  const none = () => dates.map(() => null as number | null);
  const F: Record<string, [keyof Omit<Member, 'model'>, (x: number) => number]> = {
    temperature_2m_max: ['tmax', (x) => x * 1.8 + 32], temperature_2m_min: ['tmin', (x) => x * 1.8 + 32],
    precipitation_sum: ['precip', (x) => x / 25.4],
    // Open-Meteo derives snowfall (cm) from snow water (mm) at a fixed 0.7; undo that to get water.
    snowfall_sum: ['snowWater', (x) => x / 0.7 / 25.4],
    wind_gusts_10m_max: ['gust', (x) => x * 0.621371], cloud_cover_mean: ['cloud', (x) => x],
  };
  for (const [key, vals] of Object.entries(daily)) {
    const m = key.match(/^(.+?)(?:_member(\d+))?_(ncep_gefs_seamless|ecmwf_ifs025_ensemble|icon_seamless_eps|gem_global_ensemble)$/);
    if (!m || !F[m[1]]) continue;
    const id = `${m[3]}:${m[2] ?? '00'}`, [field, f] = F[m[1]];
    if (!by.has(id)) by.set(id, { model: ENS[m[3]], tmax: none(), tmin: none(), precip: none(), snowWater: none(), gust: none(), cloud: none() });
    by.get(id)![field] = (vals as (number | null)[]).map((x) => (x == null ? null : f(x)));
  }
  return { dates, members: [...by.values()] };
}

export async function fetchEnsembles(): Promise<Ensemble[]> {
  const halves = [PLACES.slice(0, 5), PLACES.slice(5)];
  const out = await Promise.all(halves.map((ps) => json<{ daily: Rec & { time: unknown } }[]>(
    `https://ensemble-api.open-meteo.com/v1/ensemble?latitude=${ps.map((p) => p.lat)}&longitude=${ps.map((p) => p.lon)}&elevation=${ps.map((p) => Math.round(p.ft * 0.3048))}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum,wind_gusts_10m_max,cloud_cover_mean&models=gfs_seamless,ecmwf_ifs025,icon_seamless,gem_global&forecast_days=${FORECAST_DAYS}&timezone=${TZ}`,
    { cache: 'no-store' })));
  return out.flat().map((x) => parseEnsemble(x.daily));
}

export type Block = { time: string; snow: number; rain: number; gust: number; temp: number; freezing: number };
/** Next 48 hours in 3-hour blocks, from the best high-resolution model for the spot. */
export async function fetchHourly(): Promise<Block[][]> {
  const d = await json<{ hourly: Rec & { time: unknown } }[]>(
    `https://api.open-meteo.com/v1/forecast?latitude=${PLACES.map((p) => p.lat)}&longitude=${PLACES.map((p) => p.lon)}&elevation=${PLACES.map((p) => Math.round(p.ft * 0.3048))}&hourly=temperature_2m,precipitation,rain,snowfall,wind_gusts_10m,freezing_level_height&forecast_hours=48&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=${TZ}`, { cache: 'no-store' });
  const { snowRatio } = await import('./engine.ts');
  return d.map(({ hourly: h }) => {
    const t = h.time as unknown as string[];
    return Array.from({ length: Math.floor(t.length / 3) }, (_, b) => {
      const ix = [0, 1, 2].map((k) => b * 3 + k), sum = (f: (i: number) => number) => ix.reduce((a, i) => a + f(i), 0);
      return {
        time: t[b * 3], snow: sum((i) => ((h.snowfall[i] ?? 0) / 0.7 / 25.4) * snowRatio(h.temperature_2m[i] ?? 28)), rain: sum((i) => (h.rain[i] ?? 0) / 25.4),
        gust: Math.max(...ix.map((i) => h.wind_gusts_10m[i] ?? 0)), temp: sum((i) => h.temperature_2m[i] ?? 0) / 3, freezing: (sum((i) => h.freezing_level_height[i] ?? 0) / 3) * 3.28084,
      };
    });
  });
}

const STATIONS = [
  { id: 'KTRK', name: 'Truckee Airport', ft: 5900 }, { id: 'KTVL', name: 'South Lake Tahoe Airport', ft: 6260 },
  { id: 'KBLU', name: 'Blue Canyon, I-80 west', ft: 5280 }, { id: 'KRNO', name: 'Reno Airport', ft: 4400 }, { id: 'HMDC1', name: 'Homewood', ft: 7120 }, { id: 'SLIDE', name: 'Slide Mountain ridge', ft: 9650 },
];
export async function fetchGround(): Promise<Ground[]> {
  const r = await Promise.allSettled(STATIONS.map(async (s) => {
    const { properties: p } = await json<{ properties: Record<string, { value: number | null } | string> }>(`https://api.weather.gov/stations/${s.id}/observations/latest`, { headers: UA, cache: 'no-store' });
    const v = (k: string, f: (x: number) => number) => { const x = (p[k] as { value: number | null } | undefined)?.value; return x == null ? null : f(x); };
    return { station: s.id, name: s.name, ft: s.ft, time: p.timestamp as string, visMi: v('visibility', (x) => x / 1609.34), gustMph: v('windGust', (x) => x * 0.621371), windMph: v('windSpeed', (x) => x * 0.621371), tempF: v('temperature', (x) => x * 1.8 + 32), text: (p.textDescription as string) ?? '' };
  }));
  return r.flatMap((x) => (x.status === 'fulfilled' ? [x.value] : []));
}
export async function fetchAlerts(): Promise<Alert[]> {
  const d = await json<{ features: { properties: Record<string, string | null> & { geocode?: { UGC?: string[] } } }[] }>(`https://api.weather.gov/alerts/active?zone=${ZONES.join()}`, { headers: UA, cache: 'no-store' });
  const by = new Map<string, Alert>();
  for (const { properties: p } of d.features) {
    if (/^(test|cancel)/i.test(p.status ?? '') || /cancel/i.test(p.messageType ?? '')) continue;
    const zones = (p.geocode?.UGC ?? []).filter((z) => ZONES.includes(z)), ends = p.ends ?? null, old = by.get(`${p.event}|${p.ends}`);
    // The end time is only the event's own. `expires` is when the notice is next reissued, not when the danger passes.
    if (old) old.zones = [...new Set([...old.zones, ...zones])]; else by.set(`${p.event}|${p.ends}`, { event: p.event!, headline: p.headline ?? '', ends, starts: p.onset ?? null, severity: p.severity ?? '', instruction: p.instruction ?? null, zones });
  }
  return [...by.values()];
}
/** Key messages from the National Weather Service Reno forecasters (public domain). */
export async function fetchDiscussion(): Promise<{ issued: string; key: string[]; full: string }> {
  const d = await json<{ issuanceTime: string; productText: string }>('https://api.weather.gov/products/types/AFD/locations/REV/latest', { headers: UA, cache: 'no-store' });
  const t = d.productText ?? '', block = t.match(/\.KEY MESSAGES\.\.\.([\s\S]*?)&&/)?.[1] ?? '';
  return { issued: d.issuanceTime, key: block.split(/\n\s*\*\s+/).slice(1).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean), full: t };
}

export const SNOTEL = [
  { id: '784:CA:SNTL', name: 'Palisades Tahoe', ft: 8010, lat: 39.18986, lon: -120.26576 }, { id: '428:CA:SNTL', name: 'Donner Summit', ft: 6890, lat: 39.32565, lon: -120.36807 },
  { id: '652:NV:SNTL', name: 'Mt. Rose', ft: 8810, lat: 39.31573, lon: -119.89473 }, { id: '518:CA:SNTL', name: 'Heavenly', ft: 8540, lat: 38.92431, lon: -119.91641 },
  { id: '1067:CA:SNTL', name: 'Carson Pass', ft: 8360, lat: 38.6927, lon: -120.0022 }, { id: '463:CA:SNTL', name: 'Echo Peak', ft: 7650, lat: 38.849, lon: -120.0795 },
];
type Awdb = { stationTriplet: string; data: { stationElement: { elementCode: string }; values: { date: string; value?: number; median?: number }[] }[] }[];
const awdb = (els: string, begin: string, end: string, dur = 'DAILY') => json<Awdb>(
  `https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data?stationTriplets=${SNOTEL.map((s) => s.id)}&elements=${els}&duration=${dur}&beginDate=${begin}&endDate=${end}&centralTendencyType=MEDIAN`, { cache: 'no-store' });
export const ymd = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d);
export const addDays = (d: string, n: number) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);

export type Snow = { name: string; ft: number; depth: number | null; swe: number | null; median: number | null; pct: number | null; date: string };
export async function fetchSnowpack(): Promise<Snow[]> {
  const today = ymd(new Date()), d = await awdb('WTEQ,SNWD', addDays(today, -4), today);
  return SNOTEL.flatMap((s) => {
    const x = d.find((r) => r.stationTriplet === s.id); if (!x) return [];
    const last = (c: string) => x.data.find((e) => e.stationElement.elementCode === c)?.values.filter((v) => v.value != null).at(-1);
    const w = last('WTEQ'), h = last('SNWD');
    return [{ name: s.name, ft: s.ft, depth: h?.value ?? null, swe: w?.value ?? null, median: w?.median ?? null, pct: w?.value != null && w.median ? Math.round((w.value / w.median) * 100) : null, date: w?.date ?? '' }];
  });
}

export type Triple = [number, number, number];
/** Past forecasts by lead day, and what the mountain sensors then measured. */
export async function fetchHistory(): Promise<{ fc: Map<string, Triple>; obs: Map<string, [number | null, number | null, number | null]>; dates: string[] }> {
  const det: [ModelId, string][] = [['gfs', 'gfs_seamless'], ['ecmwf', 'ecmwf_ifs025'], ['icon', 'icon_seamless'], ['gem', 'gem_seamless']];
  const today = ymd(new Date()), vars = [1, 3, 5, 7].flatMap((l) => [`temperature_2m_previous_day${l}`, `precipitation_previous_day${l}`]);
  const [sn, ...runs] = await Promise.all([awdb('PREC,TMAX,TMIN', addDays(today, -94), today), ...det.map(([, m]) => json<{ hourly: Rec & { time: unknown } }[]>(
    `https://previous-runs-api.open-meteo.com/v1/forecast?latitude=${SNOTEL.map((s) => s.lat)}&longitude=${SNOTEL.map((s) => s.lon)}&elevation=${SNOTEL.map((s) => Math.round(s.ft * 0.3048))}&hourly=${vars}&models=${m}&past_days=92&forecast_days=1&timezone=${encodeURIComponent('Etc/GMT+8')}`, { cache: 'no-store' }))]);
  const fc = new Map<string, Triple>(), obs = new Map<string, [number | null, number | null, number | null]>(), dates = new Set<string>();
  runs.forEach((locs, k) => locs.forEach(({ hourly: h }, s) => {
    const time = h.time as unknown as string[];
    for (const l of [1, 3, 5, 7]) for (let i = 0; i + 24 <= time.length; i += 24) {
      const t = h[`temperature_2m_previous_day${l}`].slice(i, i + 24), p = h[`precipitation_previous_day${l}`].slice(i, i + 24);
      if (t.includes(null) || p.includes(null)) continue;
      const date = time[i].slice(0, 10); if (date >= today) continue; dates.add(date);
      fc.set(`${det[k][0]}|${l}|${s}|${date}`, [Math.max(...(t as number[])) * 1.8 + 32, Math.min(...(t as number[])) * 1.8 + 32, (p as number[]).reduce((a, b) => a + b, 0) / 25.4]);
    }
  }));
  SNOTEL.forEach((s, k) => {
    const get = (c: string) => new Map(sn.find((r) => r.stationTriplet === s.id)?.data.find((e) => e.stationElement.elementCode === c)?.values.map((v) => [v.date.slice(0, 10), v.value ?? null]));
    const P = get('PREC'), H = get('TMAX'), L = get('TMIN');
    // PREC accumulates; best fit to forecasts is reading(D) - reading(D-1), checked against a one-day shift either way.
    for (const d of dates) { const a = P.get(addDays(d, -1)), b = P.get(d); obs.set(`${k}|${d}`, [H.get(d) ?? null, L.get(d) ?? null, a != null && b != null && b >= a ? b - a : null]); }
  });
  return { fc, obs, dates: [...dates].sort() };
}

/** Latest three-month El Nino index from NOAA. */
export async function fetchOni(): Promise<{ season: string; year: number; value: number }> {
  const r = await fetch('https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt', { cache: 'no-store', signal: AbortSignal.timeout(15_000) });
  const [season, year, , value] = (await r.text()).trim().split('\n').at(-1)!.trim().split(/\s+/);
  if (!r.ok || !Number.isFinite(Number(value))) throw new Error('ONI unreadable');
  return { season, year: Number(year), value: Number(value) };
}

export type Headline = { source: string; title: string; url: string; at: string };
// Public RSS feeds. Reno and Sacramento stations cover a wide area, so their headlines must name our region.
const FEEDS: { source: string; url: string; wide?: boolean }[] = [
  { source: 'South Tahoe Now', url: 'https://southtahoenow.com/feed' }, { source: 'Sierra Sun', url: 'https://www.sierrasun.com/feed/' }, { source: 'Tahoe Daily Tribune', url: 'https://www.tahoedailytribune.com/feed/' },
  { source: 'KOLO 8 Reno', url: 'https://www.kolotv.com/arc/outboundfeeds/rss/?outputType=xml', wide: true }, { source: 'KRNV News 4 Reno', url: 'https://mynews4.com/news/local.rss', wide: true }, { source: 'KCRA 3', url: 'https://www.kcra.com/topstories-rss', wide: true },
];
const REGION = /tahoe|sierra|truckee|donner|reno|washoe|northern nevada|i-80|highway 50|mt\.? rose|palisades|northstar|heavenly|kirkwood/i;
const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const plain = (s: string) => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, '').replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (m, d, h, n) => { const c = d ? Number(d) : h ? parseInt(h, 16) : 0; return c > 0 && c <= 0x10ffff ? String.fromCodePoint(c) : ENT[n] ?? m; }).replace(/\s+/g, ' ').trim();
export function parseFeed(xml: string, source: string, wide = false): Headline[] {
  const tag = (i: string, t: string) => plain(i.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`))?.[1] ?? '');
  return (xml.match(/<item[ >][\s\S]*?<\/item>/g) ?? []).slice(0, 30).map((i) => ({ source, title: tag(i, 'title').slice(0, 160), url: tag(i, 'link'), at: tag(i, 'pubDate') }))
    .filter((h) => h.title && /^https?:\/\//.test(h.url) && Number.isFinite(Date.parse(h.at)) && (!wide || REGION.test(h.title)));
}
export async function fetchNews(): Promise<Headline[]> {
  const r = await Promise.allSettled(FEEDS.map(async (f) => { const x = await fetch(f.url, { headers: { 'User-Agent': 'tahoe-weather-site' }, cache: 'no-store', signal: AbortSignal.timeout(10_000) }); if (!x.ok) throw new Error(`${f.source} ${x.status}`); return parseFeed(await x.text(), f.source, f.wide); }));
  if (r.every((x) => x.status === 'rejected')) throw new Error('no news feed answered');
  const seen = new Set<string>();
  return r.flatMap((x) => (x.status === 'fulfilled' ? x.value : [])).filter((h) => !seen.has(h.title) && seen.add(h.title)).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 60);
}
