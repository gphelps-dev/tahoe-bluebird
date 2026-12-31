import type { Day, Range } from './engine.ts';
const f = (o: Intl.DateTimeFormatOptions) => (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { ...o, timeZone: 'UTC' });
export const weekday = f({ weekday: 'short' }), shortDate = f({ month: 'short', day: 'numeric' }), longDay = f({ weekday: 'long', month: 'long', day: 'numeric' }), midDay = f({ weekday: 'short', month: 'short', day: 'numeric' });
export const pct = (x: number) => (x > 0 && x < 0.01 ? '<1%' : `${Math.round(x * 100)}%`);
export const inches = (r: Range) => { const a = Math.round(r.lo), b = Math.max(1, Math.round(r.hi)); return a === b ? `${b} in` : `${a}–${b} in`; };
export const clock = (iso: string) => new Date(iso).toLocaleString('en-US', { timeZone: 'America/Los_Angeles', weekday: 'short', hour: 'numeric', minute: '2-digit' });
/** Sky colour: storm slate through to bluebird, by cloud and chance of precipitation. */
export function sky(d: Day): string {
  const clear = Math.max(0, Math.min(1, (1 - d.cloud / 100) * 0.7 + (1 - d.pWet) * 0.35 + d.pBluebird * 0.5));
  const a = [62, 82, 114], b = [0, 98, 240];
  return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * clear)).join(' ')})`;
}
