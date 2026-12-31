// Caltrans' official road report, one page per highway. Nevada publishes its feed only to registered developers.
export type Level = 'closed' | 'chains' | 'slow' | 'clear';
export type Notice = { level: Level; what: string; where: string; why: string };
export type Road = { id: string; name: string; at: string; level: Level; notices: Notice[] };
export const ROADS = [
  { id: '80', name: 'I-80', over: 'Donner Summit' }, { id: '50', name: 'US-50', over: 'Echo Summit' }, { id: '89', name: 'Hwy\u00a089', over: 'West Shore and Luther Pass' },
  { id: '267', name: 'Hwy\u00a0267', over: 'Truckee to Kings Beach' }, { id: '28', name: 'Hwy\u00a028', over: 'North Shore' }, { id: '88', name: 'Hwy\u00a088', over: 'Carson Pass' },
];
/** The California highways people use to reach each place. An empty list means the route is on Nevada roads. */
export const ROUTES: Record<string, string[]> = { northstar: ['80', '267'], palisades: ['80', '89'], 'sugar-bowl': ['80'], 'mt-rose': [], heavenly: ['50'], sierra: ['50'], kirkwood: ['88'], truckee: ['80', '89', '267'], 'tahoe-city': ['80', '89', '28'], 'south-lake': ['50', '89'], reno: ['80'] };
const NEAR = /\((?:[^()]*\W)?(Placer|Nevada|El Dorado|Alpine|Amador|Washoe|Sierra)\b[^()]*Co\)/i, ANY = /\([^()]*\bCo\)/i;
const rank: Level[] = ['closed', 'chains', 'slow', 'clear'];

function read(text: string): Notice | null {
  // Truck rules and lane or ramp work do not decide whether a skier can get through.
  if (/please research chain control/i.test(text)) return null;
  if (/tractor|semi-?trailer|\btrucks?\b|big rigs?/i.test(text) && !/all (other )?(vehicles|traffic)/i.test(text)) return null;
  if (/for campers, trailers/i.test(text) && !/closed/i.test(text)) return null;
  const partial = /\b(lanes?|ramps?|shoulder)\b[^-]*\bclosed\b/i.test(text), closed = !partial && /\bclosed\b/i.test(text);
  const chains = /chains?\b[^-]*\brequired/i.test(text);
  const level: Level = closed ? 'closed' : chains ? 'chains' : 'slow';
  const what = closed ? 'Closed' : !chains ? (/wind/i.test(text) ? 'Wind advisory' : /(1|one)-way|controlled|held|holding|delay/i.test(text) ? 'Delays' : partial ? 'Lane closed' : 'Advisory')
    : /chains or (snow tires|traction)/i.test(text) ? 'Chains or snow tires' : /except (4|four)/i.test(text) ? 'Chains, or 4WD with snow tires' : 'Chains on every vehicle';
  const clean = text.replace(/\*\*For \w+ Traffic:\s*/i, '').replace(/\s*\([^()]*\bCo\)/gi, '').replace(/(^|\s)\/([^/]+)\/(?=\s|$)/g, ' ($2)');
  const [head, ...tail] = clean.split(/\s-\s/);
  const where = (head.match(/\b(?:from|at|between)\s+(?!all\b)(.+)$/i)?.[0] ?? head).replace(/^from (the )?/i, '').replace(/\bthe (Nevada State Line|Jct)/gi, '$1').replace(/\bJct( of)?\b/g, 'junction$1').replace(/\s+([),])/g, '$1').replace(/\s+/g, ' ').trim();
  return { level, what, where: where[0].toUpperCase() + where.slice(1), why: tail.map((t) => t.trim()).find((t) => /^due to/i.test(t))?.toLowerCase() ?? '' };
}
/** Turns "December 30th, 2026 at 09:29 PM", which is Pacific time, into an instant. */
export function reportTime(html: string): string | null {
  const m = html.match(/as of \w+, (\w+) (\d+)\w*, (\d{4}) at (\d+:\d+) ([AP]M)/i); if (!m) return null;
  for (const z of ['-0800', '-0700']) { const d = new Date(`${m[1]} ${m[2]}, ${m[3]} ${m[4]} ${m[5]} ${z}`); if (d.toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles', hour: '2-digit', minute: '2-digit' }) === `${m[4].padStart(5, '0')} ${m[5].toUpperCase()}`) return d.toISOString(); }
  return null;
}
export function parseRoad(html: string, id: string, name: string): Road | null {
  const at = reportTime(html), body = html.slice(html.search(/latest reported as of/i)).split(/<hr/i)[0];
  if (!at || !new RegExp(`<h3>[^<]*\\b${id}\\s*</h3>`).test(body)) return null;
  const lines = [...body.matchAll(/<p>([\s\S]*?)<\/p>/g)].map((m) => m[1].replace(/<strong>[\s\S]*?<\/strong>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#?\w+;/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
  if (!lines.length) return null; // Nothing understood is not the same as nothing wrong.
  const seen = new Set<string>();
  const notices = lines.filter((l) => !/no traffic restrictions/i.test(l) && (NEAR.test(l) || !ANY.test(l))).map(read).filter((n): n is Notice => !!n)
    .filter((n) => { const k = n.what + n.where.toLowerCase().split(' to ').sort().join(); return !seen.has(k) && !!seen.add(k); }).sort((a, b) => rank.indexOf(a.level) - rank.indexOf(b.level));
  return { id, name, at, level: notices[0]?.level ?? 'clear', notices };
}
export async function fetchRoads(): Promise<(Road | null)[]> {
  const r = await Promise.allSettled(ROADS.map(async (x) => { const res = await fetch(`https://roads.dot.ca.gov/roadscell.php?roadnumber=${x.id}`, { headers: { 'User-Agent': 'tahoe-weather-site' }, cache: 'no-store', signal: AbortSignal.timeout(12_000) }); if (!res.ok) throw new Error(`road ${x.id} ${res.status}`); return parseRoad(await res.text(), x.id, x.name); }));
  const out = r.map((x) => (x.status === 'fulfilled' ? x.value : null));
  if (out.every((x) => !x)) throw new Error('no road report could be read');
  return out;
}
/** Reports older than 90 minutes are treated as missing. */
export const current = (all: (Road | null)[] | null, now: number) => ROADS.map((x) => { const r = all?.find((y) => y?.id === x.id) ?? null; return { ...x, road: r && now - Date.parse(r.at) < 90 * 6e4 ? r : null }; });
/** One line for the top of the page. */
export function roadSummary(place: string, all: (Road | null)[] | null, now: number): string {
  const mine = current(all, now).filter((x) => ROUTES[place]?.includes(x.id)); if (!mine.length) return 'Check Nevada roads';
  const names = (l: Level) => mine.filter((x) => x.road?.level === l).map((x) => x.name), list = (a: string[]) => a.length > 2 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a.join(' and ');
  const parts = [names('closed').length && `Closure on ${list(names('closed'))}`, names('chains').length && `chain controls on ${list(names('chains'))}`, names('slow').length && `advisory on ${list(names('slow'))}`].filter(Boolean) as string[];
  const missing = mine.filter((x) => !x.road).map((x) => x.name); if (missing.length) parts.push(`no report for ${list(missing)}`);
  const s = parts.join(', ') || `No restrictions reported on ${list(mine.map((x) => x.name))}`; return s[0].toUpperCase() + s.slice(1);
}
export const roadsText = (all: (Road | null)[] | null, now: number) => `${current(all, now).map((x) => `${x.name}: ${!x.road ? 'report unavailable' : x.road.notices.map((n) => `${n.what}, ${n.where}${n.why ? ' ' + n.why : ''}`).join('; ') || 'no restrictions reported'}`).join('\n')}\nNevada roads (Mt. Rose Highway NV-431, US-50 east shore, I-80 in Nevada, NV-207): not covered here, see nvroads.com`;
