// What a route looks like on a chosen day. Closures are only ever reported live, never predicted.
import { slot, type Typical } from './calendar.ts';
import type { Day } from './engine.ts';
import { inches } from './format.ts';
export type Outlook = { kind: 'forecast' | 'typical'; odds: number; say: string; amount: string; detail: string } | null;
export type Pass = { days: Pick<Day, 'date' | 'snow' | 'pSnow1' | 'pSnow6' | 'gust' | 'low'>[]; usual: Typical[] | null };
export function outlook(p: Pass | undefined, date: string): Outlook {
  const d = p?.days.find((x) => x.date === date);
  if (d) {
    const snow = d.snow.hi < 0.5 ? 'Little or no snow' : `${inches(d.snow)} of snow`;
    return { amount: d.snow.hi < 0.5 ? 'little or none' : inches(d.snow), kind: 'forecast', odds: d.pSnow1, say: d.pSnow1 >= 0.6 ? 'Snow likely' : d.pSnow1 >= 0.25 ? 'Snow possible' : 'Snow unlikely', detail: `${snow}, low near ${Math.round(d.low.mid)}°${d.gust ? `, gusts near ${Math.round(d.gust.mid)} mph` : ''}.` };
  }
  const t = p?.usual?.[slot(date)];
  return t ? { amount: '', kind: 'typical', odds: t[0] / 100, say: `Snow on ${t[0]}% of days`, detail: `Usual low ${t[4]}°. Based on the past 30 years around this date.` } : null;
}
