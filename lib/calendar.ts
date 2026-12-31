// Calendar maths. No network and no server-only imports, so the browser can use it too.
import { BLUEBIRD, snowRatio } from './engine.ts';
/** Typical day from past years: chance of 1 in. of snow, chance of bluebird, chance of rain or snow (all %), high and low (F). */
export type Typical = [snow: number, bluebird: number, wet: number, high: number, low: number];
export type History = { time: string[] } & Record<'temperature_2m_max' | 'temperature_2m_min' | 'precipitation_sum' | 'snowfall_sum' | 'cloud_cover_mean' | 'wind_gusts_10m_max', (number | null)[]>;
export const YEARS = 30;
const DAY = 86400e3;
/** Position of a date in a 366-day year, so Feb 29 has its own slot. */
export const slot = (date: string) => Math.round((Date.parse(`2000-${date.slice(5)}T00:00:00Z`) - Date.UTC(2000, 0, 1)) / DAY);
export const addDays = (date: string, n: number) => new Date(Date.parse(date + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);
/** Each date pools the week either side of it across all years, about 450 past days. */
export function typical(h: History, reach = 7): Typical[] {
  const days = h.time.map((t, i) => {
    const hi = h.temperature_2m_max[i], lo = h.temperature_2m_min[i], wet = h.precipitation_sum[i], cloud = h.cloud_cover_mean[i], gust = h.wind_gusts_10m_max[i];
    if (hi == null || lo == null || wet == null || cloud == null || gust == null) return null;
    // The archive uses a fixed 7:1 snow ratio. Undo it and use the same ratio as the forecast.
    const snow = ((h.snowfall_sum[i] ?? 0) / 7) * snowRatio((hi + lo) / 2);
    return { k: slot(t), hi, lo, snow: +(snow >= 1), wet: +(wet >= 0.04), blue: +(wet <= BLUEBIRD.precip && cloud <= BLUEBIRD.cloud && gust <= BLUEBIRD.gust) };
  }).filter((x) => x != null);
  const by = Array.from({ length: 366 }, () => [] as typeof days);
  for (const d of days) by[d.k].push(d);
  return by.map((_, k) => {
    const near = Array.from({ length: reach * 2 + 1 }, (_, j) => by[(k + j - reach + 366) % 366]).flat();
    const mean = (f: (d: (typeof days)[number]) => number) => near.reduce((a, d) => a + f(d), 0) / near.length;
    return [Math.round(mean((d) => d.snow) * 100), Math.round(mean((d) => d.blue) * 100), Math.round(mean((d) => d.wet) * 100), Math.round(mean((d) => d.hi)), Math.round(mean((d) => d.lo))];
  });
}
/** Late in a month, start on the next one: under a week left is already on the 14-day strip. */
export const startMonth = (today: string) => (addDays(today, 7).slice(0, 7) === today.slice(0, 7) ? 0 : 1);
/** A month as rows of seven, Sunday first, with nulls outside the month. `offset` counts months from `today`. */
export function month(today: string, offset: number): { title: string; days: (string | null)[] } {
  const first = new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1 + offset, 1)), n = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array(first.getUTCDay()).fill(null), ...Array.from({ length: n }, (_, i) => addDays(first.toISOString().slice(0, 10), i))];
  while (cells.length % 7) cells.push(null);
  while (cells.slice(0, 7).every((d) => !d || d < today)) cells.splice(0, 7); // weeks already over
  return { title: first.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }), days: cells };
}
