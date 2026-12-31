import { fmtVis, type Alert, type Ground } from './engine.ts';
import type { Block, Headline } from './sources.ts';

export type Check = { who: string; says: string; sensors: string; result: 'match' | 'conflict' | 'unknown' | 'none'; warning?: boolean; url?: string };
const SEVERE = /blizzard|white-?\s?out|zero visibility/i;
const CALM = /\b(no|not|without|isn.t)\b[^.]*(blizzard|white-?\s?out)|(blizzard|white-?\s?out|storm)\b[^.]*\b(ends?|ended|(?:is|are|now) over|over$|expires?|expired|cancel\w*|lifted|downgrad\w*|clears? out|exits?)\b|\b(blue skies|bluebird|sunny|clear skies)\b/i;
// Headlines about the past or the future make no claim about right now.
const NOT_NOW = /\b(ahead|forecast\w*|expected|coming|could|may|might|will|prepare\w*|tomorrow|watch|history|years?|recap|last (week|month|year)|tips|how to|what is)\b/i;
export const claim = (title: string): 'severe' | 'calm' | null => (NOT_NOW.test(title) ? null : CALM.test(title) ? 'calm' : SEVERE.test(title) ? 'severe' : null);

/** Holds each report up against instruments that reported in the last two hours. */
export function checkReports(o: { ground: Ground[]; alerts: Alert[] | null; block?: Block; place: string; news: Headline[] | null; now: number }): Check[] {
  const live = o.ground.filter((g) => o.now - Date.parse(g.time) < 2 * 3600e3);
  const seeing = live.filter((g) => g.visMi != null).sort((a, b) => a.visMi! - b.visMi!), windy = live.filter((g) => g.gustMph != null).sort((a, b) => b.gustMph! - a.gustMph!);
  const vis = seeing[0], gust = windy[0], blind = !!vis && vis.visMi! <= 0.25, gale = !!gust && gust.gustMph! >= 35;
  const saw = [vis && `${fmtVis(vis.visMi!)} at worst`, gust && `top gust ${Math.round(gust.gustMph!)} mph`].filter(Boolean).join(', ') || 'No live reading';
  const out: Check[] = [], live_ = (o.alerts ?? []).filter((a) => !a.starts || Date.parse(a.starts) <= o.now);
  const severe: Check['result'] = blind ? 'match' : seeing.length >= 2 && vis.visMi! > 0.5 ? 'conflict' : 'unknown';
  const blizzard = live_.find((a) => /blizzard warning/i.test(a.event)), storm = live_.find((a) => /winter storm warning/i.test(a.event));
  if (blizzard) out.push({ who: 'National Weather Service', says: 'Blizzard: under ¼ mile, 35 mph gusts', sensors: saw, warning: true, result: blind && gale ? 'match' : severe === 'conflict' && gust && !gale ? 'conflict' : 'unknown' });
  else if (storm) { const s = live.find((g) => /snow|ice|sleet|wintry/i.test(g.text)); out.push({ who: 'National Weather Service', says: 'Winter storm', sensors: s ? `${s.text} at ${s.name}` : saw, result: s ? 'match' : 'unknown' }); }
  if (o.alerts && !blizzard && blind) out.push({ who: 'National Weather Service', says: 'No blizzard warning', sensors: saw, result: 'conflict' });
  if (o.block && gust) { const m = o.block.gust, r = gust.gustMph!, off = Math.abs(m - r) > 15 && Math.max(m, r) > 1.5 * Math.min(m, r); out.push({ who: 'Weather models', says: `Gusts to ${Math.round(m)} mph ${o.place}`, sensors: `${Math.round(r)} mph, highest at ${gust.name}`, result: off ? 'conflict' : 'match' }); }
  for (const n of o.news ?? []) {
    const c = claim(n.title); if (!c || o.now - Date.parse(n.at) > 6 * 3600e3) continue;
    out.push({ who: n.source, says: n.title, sensors: saw, url: n.url, result: c === 'severe' ? severe : blind ? 'conflict' : vis && vis.visMi! >= 3 ? 'match' : 'unknown' });
    if (out.length >= 6) break;
  }
  if (o.news?.length && !out.some((x) => x.url)) out.push({ who: 'Local news', says: 'No headline claims a blizzard or whiteout now', sensors: saw, result: blind ? 'conflict' : 'none' });
  return out;
}
