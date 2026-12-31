import { TAHOE, zoneOf } from './zones.ts';
// Pure forecast maths. No network, so it can be tested directly.
export type ModelId = 'gfs' | 'ecmwf' | 'icon' | 'gem';
export const MODELS: { id: ModelId; name: string; from: string }[] = [
  { id: 'ecmwf', name: 'ECMWF', from: 'Europe' },
  { id: 'gfs', name: 'GFS', from: 'United States' },
  { id: 'icon', name: 'ICON', from: 'Germany' },
  { id: 'gem', name: 'GEM', from: 'Canada' },
];
export const LEADS = [1, 3, 5, 7] as const;
export type Lead = (typeof LEADS)[number];
export type VarId = 'tmax' | 'tmin' | 'precip';
export type Cell = { mae: number; bias: number; maeUnbiased: number; n: number };
/** skill[var][lead][model] */
export type Skill = Record<VarId, Record<Lead, Partial<Record<ModelId, Cell>>>>;

export type Member = { model: ModelId; tmax: N[]; tmin: N[]; precip: N[]; snowWater: N[]; gust: N[]; cloud: N[] };
type N = number | null;
export type Range = { lo: number; mid: number; hi: number };
export type Day = {
  date: string; high: Range; low: Range; snow: Range; precip: Range; gust: Range | null; cloud: number;
  pWet: number; pSnow1: number; pSnow6: number; pBluebird: number; runs: number;
  byModel: { model: ModelId; snow: Range; high: number; weight: number; pBluebird: number | null }[];
};
export type Scenario = { name: string; share: number; snow: number; daily: number[]; peak: string | null };

export const leadFor = (i: number): Lead => (i < 2 ? 1 : i < 4 ? 3 : i < 6 ? 5 : 7);
const cell = (s: Skill, v: VarId, lead: Lead, m: ModelId): Cell | undefined => {
  for (let k = LEADS.indexOf(lead); k >= 0; k--) { const c = s[v][LEADS[k]][m]; if (c) return c; }
};
/** Inverse-square-error weights, normalised over the models that have data. */
export function weights(s: Skill, v: VarId, lead: Lead, present: ModelId[]): Partial<Record<ModelId, number>> {
  const raw = present.map((m) => { const c = cell(s, v, lead, m); return c ? 1 / Math.max(v === 'precip' ? c.mae : c.maeUnbiased, 0.01) ** 2 : 0; });
  const sum = raw.reduce((a, b) => a + b, 0);
  return Object.fromEntries(present.map((m, i) => [m, sum ? raw[i] / sum : 1 / present.length]));
}
export function quantile(xs: [number, number][], q: number): number {
  const a = [...xs].sort((x, y) => x[0] - y[0]);
  const total = a.reduce((t, x) => t + x[1], 0);
  let acc = 0;
  for (const [v, w] of a) { acc += w; if (acc >= q * total - 1e-9) return v; }
  return a.at(-1)?.[0] ?? 0;
}
const range = (xs: [number, number][]): Range => ({ lo: quantile(xs, 0.1), mid: quantile(xs, 0.5), hi: quantile(xs, 0.9) });
const prob = (xs: [number, number][], f: (v: number) => boolean) => {
  let a = 0, t = 0; for (const [v, w] of xs) { t += w; if (f(v)) a += w; } return t ? a / t : 0;
};
/** Inches of snow per inch of water: wet near freezing, light when cold. */
export function snowRatio(tempF: number): number {
  if (tempF >= 32) return 8;
  if (tempF <= 10) return 16;
  return 8 + ((32 - tempF) / 22) * 8;
}
// Definition used everywhere on the site.
export const BLUEBIRD = { precip: 0.02, cloud: 30, gust: 30 };

export function buildDays(dates: string[], members: Member[], skill: Skill): Day[] {
  return dates.map((date, i) => {
    const lead = leadFor(i);
    const live = members.filter((m) => m.precip[i] != null && m.tmax[i] != null && m.tmin[i] != null);
    const present = [...new Set(live.map((m) => m.model))];
    const count = (m: ModelId, l = live) => l.filter((x) => x.model === m).length;
    const wP = weights(skill, 'precip', lead, present), wH = weights(skill, 'tmax', lead, present), wL = weights(skill, 'tmin', lead, present);
    const bias = (v: VarId, m: ModelId) => cell(skill, v, lead, m)?.bias ?? 0;
    const rows = live.map((m) => {
      const high = m.tmax[i]! - bias('tmax', m.model), low = m.tmin[i]! - bias('tmin', m.model);
      return { m: m.model, high, low: Math.min(low, high), precip: m.precip[i]!, snow: (m.snowWater[i] ?? 0) * snowRatio((high + low) / 2), gust: m.gust[i], cloud: m.cloud[i] ?? 100, w: wP[m.model]! / count(m.model) };
    });
    const pick = (f: (r: (typeof rows)[number]) => number, w?: typeof wP): [number, number][] => rows.map((r) => [f(r), w ? w[r.m]! / count(r.m) : r.w]);
    const fair = (r: (typeof rows)[number]) => r.precip <= BLUEBIRD.precip && r.cloud <= BLUEBIRD.cloud;
    const windy = rows.filter((r) => r.gust != null);
    const pFair = prob(rows.map((r) => [fair(r) ? 1 : 0, r.w]), (v) => v === 1);
    // Two of the four models publish no gusts, so calm odds come from the fair-weather runs that do.
    const fairWindy = windy.filter(fair);
    const base = fairWindy.length >= 5 ? fairWindy : windy;
    const pCalm = base.length ? prob(base.map((r) => [r.gust!, r.w]), (g) => g <= BLUEBIRD.gust) : 1;
    return {
      date, runs: rows.length,
      high: range(pick((r) => r.high, wH)), low: range(pick((r) => r.low, wL)),
      snow: range(pick((r) => r.snow)), precip: range(pick((r) => r.precip)),
      gust: windy.length ? range(windy.map((r) => [r.gust!, r.w])) : null,
      cloud: quantile(pick((r) => r.cloud), 0.5),
      pWet: prob(pick((r) => r.precip), (v) => v >= 0.1), pSnow1: prob(pick((r) => r.snow), (v) => v >= 1), pSnow6: prob(pick((r) => r.snow), (v) => v >= 6), pBluebird: pFair * pCalm,
      byModel: MODELS.filter((m) => present.includes(m.id)).map(({ id }) => {
        const mine = rows.filter((r) => r.m === id);
        return { model: id, weight: wP[id]!, snow: range(mine.map((r) => [r.snow, 1])), high: quantile(mine.map((r) => [r.high, 1]), 0.5), pBluebird: mine.filter(fair).length / mine.length };
      }),
    };
  });
}

/** Sum of snow across days, computed per run so the range stays honest. */
export function snowTotal(members: Member[], from: number, to: number, skill: Skill): Range {
  const live = members.filter((m) => m.precip.slice(from, to).every((x) => x != null) && m.tmax.slice(from, to).every((x) => x != null));
  const present = [...new Set(live.map((m) => m.model))];
  const w = weights(skill, 'precip', leadFor(Math.floor((from + to - 1) / 2)), present);
  return range(live.map((m) => {
    let t = 0;
    for (let i = from; i < to; i++) t += (m.snowWater[i] ?? 0) * snowRatio((m.tmax[i]! + (m.tmin[i] ?? m.tmax[i]!)) / 2);
    return [t, w[m.model]! / live.filter((x) => x.model === m.model).length];
  }));
}

/** Groups full-length runs into three storylines with k-means on daily precipitation. */
export function scenarios(dates: string[], members: Member[], from = 3): Scenario[] {
  const live = members.filter((m) => m.precip.slice(from).every((x) => x != null) && m.precip.length === dates.length);
  if (live.length < 12) return [];
  const vec = live.map((m) => m.precip.slice(from).map((x) => Math.log1p(x! * 4)));
  const total = live.map((m) => m.precip.slice(from).reduce<number>((a, x) => a + x!, 0));
  const order = live.map((_, i) => i).sort((a, b) => total[a] - total[b]);
  let c = [0.1, 0.5, 0.9].map((q) => vec[order[Math.floor(q * (order.length - 1))]]);
  let label: number[] = [];
  for (let it = 0; it < 40; it++) {
    const next = vec.map((v) => { const d = c.map((k) => k.reduce((s, x, j) => s + (x - v[j]) ** 2, 0)); return d.indexOf(Math.min(...d)); });
    if (next.every((x, i) => x === label[i])) break;
    label = next;
    c = c.map((old, k) => { const g = vec.filter((_, i) => label[i] === k); return g.length ? old.map((_, j) => g.reduce((s, v) => s + v[j], 0) / g.length) : old; });
  }
  const per = new Map<ModelId, number>(); live.forEach((m) => per.set(m.model, (per.get(m.model) ?? 0) + 1));
  const out = [0, 1, 2].map((k) => {
    const g = live.filter((_, i) => label[i] === k);
    const share = g.reduce((s, m) => s + 1 / per.get(m.model)! / per.size, 0);
    const daily = dates.slice(from).map((_, j) => g.length ? g.reduce((s, m) => { const i = j + from; return s + (m.snowWater[i] ?? 0) * snowRatio(((m.tmax[i] ?? 30) + (m.tmin[i] ?? 20)) / 2); }, 0) / g.length : 0);
    const snow = daily.reduce((a, b) => a + b, 0), top = Math.max(...daily);
    return { share, daily, snow, peak: top >= 1 ? dates[from + daily.indexOf(top)] : null, name: '' };
  }).filter((s) => s.share > 0).sort((a, b) => a.snow - b.snow);
  // Names describe the amount, so a snowy "driest" camp is never called dry.
  const low = out[0].snow < 6 ? 'Mostly dry' : 'Quieter', high = out.at(-1)!.snow >= 24 ? 'Stormy' : 'Snowier';
  const names = out.length === 3 ? [low, 'In between', high] : [low, high];
  return out.map((s, i) => ({ ...s, name: names[i] ?? '' })).sort((a, b) => b.share - a.share);
}

export type Ground = { station: string; name: string; ft: number; time: string; visMi: number | null; gustMph: number | null; windMph: number | null; tempF: number | null; text: string };
export type Alert = { event: string; headline: string; ends: string | null; starts?: string | null; severity: string; instruction: string | null; zones: string[] };
export type Verdict = { level: 'yes' | 'ridges' | 'no' | 'unknown'; title: string; why: string };
/** NWS calls it blizzard conditions when snow cuts visibility below 1/4 mile with 35 mph wind. */
export function whiteout(ground: Ground[], alerts: Alert[] | null, now: number): Verdict {
  const fresh = ground.filter((g) => g.visMi != null && now - Date.parse(g.time) < 2 * 3600e3);
  const worst = [...fresh].sort((a, b) => a.visMi! - b.visMi!)[0];
  const warned = alerts?.find((a) => /blizzard warning/i.test(a.event)) ?? alerts?.find((a) => /winter storm warning|snow squall/i.test(a.event));
  const seen = worst ? `Lowest measured visibility is ${fmtVis(worst.visMi!)} at ${worst.name}.` : 'No visibility sensor has reported in the last two hours.';
  if (worst && worst.visMi! <= 0.25) return { level: 'yes', title: `Whiteout at ${worst.name}`, why: `${seen} That is at or below the quarter-mile blizzard threshold.` };
  if (warned) return { level: 'ridges', title: worst ? 'Not a whiteout in the valleys. Assume one up high.' : 'Assume a whiteout up high', why: `${seen} A ${warned.event} is in effect, and no ridge station measures visibility.` };
  if (!worst) return { level: 'unknown', title: 'No fresh visibility reading', why: seen + (alerts ? '' : ' Warnings could not be loaded either.') };
  if (!alerts) return { level: 'unknown', title: 'Can’t rule out a whiteout', why: `${seen} Official warnings could not be loaded, so check weather.gov.` };
  return { level: 'no', title: worst.visMi! < 3 ? 'Not a whiteout, but visibility is poor' : 'No whiteout at our sensors', why: `${seen} No sensor measures the ridges.` };
}
/** Warnings for one place, or for 'tahoe' as a whole. Avalanche warnings are issued for the whole basin, so every Tahoe place shows them. */
export function localTo<A extends Alert>(id: string, ground: Ground[], alerts: A[] | null) {
  const reno = id === 'reno';
  return { ground: ground.filter((g) => (g.station === 'KRNO') === reno), alerts: alerts?.filter((a) => a.zones.some((z) => (id === 'tahoe' ? TAHOE.includes(z) : z === zoneOf(id))) || (!reno && /avalanche/i.test(a.event) && a.zones.some((z) => TAHOE.includes(z)))) ?? null };
}
export function fmtVis(mi: number): string {
  if (mi >= 9.5) return '10 miles or more';
  if (mi >= 2.75) return `${Math.round(mi)} miles`;
  const q = Math.round(mi * 4) / 4;
  if (q === 0) return 'under ¼ mile';
  const whole = Math.floor(q), f = ['', '¼', '½', '¾'][(q - whole) * 4];
  return `${whole || ''}${f} ${q > 1 ? 'miles' : 'mile'}`;
}
export function nextBluebird(days: Day[]): { day: Day; likely: boolean } {
  const hit = days.find((d) => d.pBluebird >= 0.5);
  return hit ? { day: hit, likely: true } : { day: days.reduce((a, b) => (b.pBluebird > a.pBluebird ? b : a)), likely: false };
}
