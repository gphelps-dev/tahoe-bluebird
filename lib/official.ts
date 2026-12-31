// The National Weather Service's own snowfall forecast, to hold ours up against. Grid cells come from api.weather.gov/points.
export const GRID: Record<string, string> = {"northstar":"REV/32,96","palisades":"REV/28,94","sugar-bowl":"STO/87,92","mt-rose":"REV/41,98","heavenly":"REV/36,81","sierra":"STO/92,69","kirkwood":"STO/91,63","donner-pass":"STO/87,94","truckee":"REV/31,100","tahoe-city":"REV/31,92","south-lake":"REV/34,81","reno":"REV/45,106"};
export type Official = { d1: number; d2: number }; // inches in the next 24 and 48 hours
type V = { validTime: string; value: number | null };
/** Adds up millimetres over the next hours, sharing out any period that is only partly inside. Null when the forecast does not reach that far. */
export function total(values: V[], from: number, hours: number): number | null {
  const to = from + hours * 36e5; let sum = 0, covered = 0;
  for (const v of values) {
    const [t, d] = v.validTime.split('/'), m = d?.match(/^P(?:(\d+)D)?(?:T(\d+)H)?$/); if (!m || v.value == null) continue;
    const a = Date.parse(t), len = (Number(m[1] ?? 0) * 24 + Number(m[2] ?? 0)) * 36e5, inside = Math.max(0, Math.min(a + len, to) - Math.max(a, from)); if (!len) continue;
    sum += v.value * (inside / len); covered += inside;
  }
  return covered >= hours * 36e5 * 0.9 ? sum / 25.4 : null;
}
export async function fetchOfficial(): Promise<Record<string, Official | null>> {
  const now = Date.now(), r = await Promise.all(Object.entries(GRID).map(async ([id, g]) => { try {
    const res = await fetch(`https://api.weather.gov/gridpoints/${g}`, { headers: { 'User-Agent': 'tahoe-weather-site' }, cache: 'no-store', signal: AbortSignal.timeout(12_000) }); if (!res.ok) throw new Error(String(res.status));
    const v = ((await res.json()) as { properties: { snowfallAmount: { values: V[] } } }).properties.snowfallAmount.values, d1 = total(v, now, 24), d2 = total(v, now, 48);
    return [id, d1 == null || d2 == null ? null : { d1, d2 }] as const;
  } catch { return [id, null] as const; } }));
  if (r.every(([, v]) => !v)) throw new Error('no official snowfall forecast');
  return Object.fromEntries(r);
}
/** Both sources in one phrase. A gap between them is shown as a range, never averaged away. */
export function nextSnow(model: number | null, nws: number | null | undefined): string | null {
  const have = [model, nws].filter((x): x is number => x != null); if (!have.length) return null;
  const a = Math.round(Math.min(...have)), b = Math.round(Math.max(...have));
  return b < 1 ? 'little or no snow' : a === b ? `about ${b} in of snow` : `${a} to ${b} in of snow`;
}
