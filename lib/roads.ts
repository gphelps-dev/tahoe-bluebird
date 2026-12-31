// Caltrans' official road report, one page per highway. Nevada publishes its feed only to registered developers.
export type Level = 'closed' | 'chains' | 'slow' | 'clear';
export type Direction = 'east' | 'west' | 'north' | 'south';
export type Notice = { level: Level; what: string; where: string; why: string; dir?: Direction };
export type Restriction = { level: 'closed' | 'chains'; dir?: Direction };
export type RoadRestrictions = Record<string, Restriction[]>;
export type Road = { id: string; name: string; at: string; level: Level; notices: Notice[]; low?: Notice[] }; // low: the Bay and valley end of the road
export const ROADS = [
  { id: '80', name: 'I-80', over: 'Donner Summit' }, { id: '50', name: 'US-50', over: 'Echo Summit' }, { id: '89', name: 'Hwy\u00a089', over: 'West Shore and Luther Pass' },
  { id: '267', name: 'Hwy\u00a0267', over: 'Truckee to Kings Beach' }, { id: '28', name: 'Hwy\u00a028', over: 'North Shore' }, { id: '88', name: 'Hwy\u00a088', over: 'Carson Pass' },
];
/** Roads that only matter on the Bay side of the drive. */
const BAY = [{ id: '580', name: 'I-580', over: 'Altamont Pass' }, { id: '205', name: 'I-205', over: 'Tracy' }, { id: '5', name: 'I-5', over: 'Tracy to Stockton' }];
/** Counties each road crosses between the Bay and the foothills. */
const LOW: Record<string, string> = { '80': 'San Francisco|Alameda|Contra Costa|Solano|Napa|Yolo|Sacramento', '50': 'Yolo|Sacramento', '88': 'San Joaquin', '580': 'Alameda|San Joaquin', '205': 'Alameda|San Joaquin', '5': 'San Joaquin' };
/** Ways to drive between the Bay and Tahoe, then the last stretch to the lake. `at` is where we read the weather. */
export type Drive = { id: string; name: string; over: string; bay: string[]; at: string; near: string; last?: true };
export const DRIVES: Drive[] = [
  { id: '80', name: 'I-80', over: 'Donner Pass', bay: ['80'], at: 'donner-pass', near: 'Donner Pass' },
  { id: '50', name: 'US-50', over: 'Echo Summit', bay: ['80', '50'], at: 'sierra', near: 'Sierra-at-Tahoe, by Echo Summit' },
  { id: '88', name: 'Hwy\u00a088', over: 'Carson Pass', bay: ['580', '205', '5', '88'], at: 'kirkwood', near: 'Kirkwood' },
  { id: '267', name: 'Hwy\u00a0267', over: 'Truckee to Northstar', bay: [], at: 'northstar', near: 'Northstar', last: true },
  { id: '89', name: 'Hwy\u00a089', over: 'Truckee, Emerald Bay, Luther Pass', bay: [], at: 'tahoe-city', near: 'Tahoe City', last: true },
  { id: '28', name: 'Hwy\u00a028', over: 'North Shore', bay: [], at: 'tahoe-city', near: 'Tahoe City', last: true },
];
export type Way = 'tahoe' | 'bay';
const AGAINST: Record<string, Record<Way, Direction>> = { '5': { tahoe: 'south', bay: 'north' }, '267': { tahoe: 'north', bay: 'south' } };
/** Notices for one direction. Only a notice Caltrans marks for the other direction is left out. */
export function facing<T extends Pick<Notice, 'dir'>>(id: string, list: T[], way: Way): T[] {
  const against = AGAINST[id]?.[way] ?? (['80', '50', '88', '580', '205'].includes(id) ? (way === 'tahoe' ? 'west' : 'east') : undefined);
  return against ? list.filter((n) => n.dir !== against) : list;
}
export function restrictionLevel(restrictions: RoadRestrictions | undefined, id: string, way?: Way): Restriction['level'] | undefined {
  const list = restrictions?.[id] ?? [], relevant = way ? facing(id, list, way) : list;
  return relevant.some((n) => n.level === 'closed') ? 'closed' : relevant.length ? 'chains' : undefined;
}
export const restrictionText = (level: Restriction['level']) => level === 'closed' ? 'closure reported' : 'chain controls reported';
export const placeOf = (n: Notice) => (n.dir ? `${n.dir[0].toUpperCase()}${n.dir.slice(1)}bound, ${n.where[0].toLowerCase() === 'a' && /^at /i.test(n.where) ? 'at' + n.where.slice(2) : n.where}` : n.where);
/** The California highways people use to reach each place. An empty list means the route is on Nevada roads. */
export const ROUTES: Record<string, string[]> = { northstar: ['80', '267'], palisades: ['80', '89'], 'sugar-bowl': ['80'], 'mt-rose': [], heavenly: ['50'], sierra: ['50'], kirkwood: ['88'], 'donner-pass': ['80'], truckee: ['80', '89', '267'], 'tahoe-city': ['80', '89', '28'], 'south-lake': ['50', '89'], reno: ['80'] };
/** True when the text names one of these counties, as in "(Placer Co)" or "the Yolo/Napa Co Line". */
const inCounty = (names: string) => new RegExp(`\\b(${names})(?:\\s*(?:[/,&-]|\\band\\b)\\s*[A-Z][A-Za-z ]{2,20}?)*\\s+Co\\b`, 'i');
const NEAR = inCounty('Placer|Nevada|El Dorado|Alpine|Amador|Washoe|Sierra'), ANY = /\bCo\b/;
const rank: Level[] = ['closed', 'chains', 'slow', 'clear'];

/** When wording is not understood, it is shown as an advisory. Only a line that is clearly just for big trucks is left out. */
function read(raw: string): Notice | null {
  const text = raw.replace(/please research chain control.*?(quickmap\.dot\.ca\.gov|$)/i, '').trim(); if (!text) return null;
  // The reason is judged apart from the rule: "closed due to a truck accident" closes the road to everyone.
  const parts = text.split(/\s-\s/), rule = parts.filter((p) => !/^\s*due to/i.test(p)).join(' - ').replace(/\bdue to\b.*$/i, '');
  const everyone = /\ball (other )?(vehicles|traffic|motorists)\b|\bmotorists\b/i.test(rule), first = parts[0].replace(/\bdue to\b.*$/i, '');
  if (!everyone && /tractor|semi-?trailers?|\btrucks?\b|big rigs?|permit loads/i.test(first)) return null;
  const every = /\b(all|both|(east|west|north|south)bound)\s+(\w+\s+)?lanes\b[^-]*\bclosed\b/i.test(rule);
  const partial = !every && /\b(lanes?|ramps?|shoulder)\b[^-]*\b(closed|closure)\b/i.test(rule);
  const shut = !partial && /\bclosed\b|\b(full|road|highway) closure\b|\bimpassable\b/i.test(rule), pilot = /(1|one)-way|controlled|intermittent|periodic|\d+[- ]min/i.test(rule);
  const back = /turn(ed|ing)? (around|back)/i.test(rule), held = !pilot && /\b(held|holding|stopped)\b/i.test(rule), closed = shut || back || held;
  const carry = /in their possession|must (have|carry)[^-]*chains/i.test(rule), chains = carry || /chains?\b[^-]*\b(required|mandatory|in effect)|chain controls?\b/i.test(rule);
  const level: Level = closed ? 'closed' : chains ? 'chains' : 'slow';
  const what = shut ? 'Closed' : back ? 'Traffic turned back' : held ? 'Traffic held' : !chains ? (/\bfog\b/i.test(rule) ? 'Fog advisory' : /wind/i.test(rule) ? 'High wind advisory' : pilot || /delay/i.test(rule) ? 'Delays' : partial ? 'Lane closed' : 'Advisory')
    : carry ? 'Must carry chains' : /chains or (snow tires|traction)/i.test(rule) ? 'Chains or snow tires' : /except (4|four)/i.test(rule) ? 'Chains, or 4WD with snow tires' : 'Chains on every vehicle';
  const clean = text.replace(/\*\*For \w+ Traffic:\s*/i, '').replace(/\s*\([^()]*\bCo\)/gi, '').replace(/(^|\s)\/([^/]+)\/(?=\s|$)/g, ' ($2)').split(/\s-\s/);
  const PLACED = /\b(?:from|at|between)\s+(?!all\b)(.+)$/i, head = (shut && clean.find((p) => /clos(ed|ure)/i.test(p) && PLACED.test(p))) || clean.find((p) => PLACED.test(p) && !/^due to/i.test(p)) || clean[0];
  const where = (head.match(PLACED)?.[0] ?? head).replace(/\s*\bdue to\b.*$/i, '').replace(/^from (the )?/i, '').replace(/\bthe (Nevada State Line|Jct)/gi, '$1').replace(/\bJct( of)?\b/g, 'junction$1').replace(/\s+([),])/g, '$1').replace(/\s+/g, ' ').trim() || 'See QuickMap';
  const said = [...new Set([...rule.replace(/\*\*For/i, '').matchAll(/\b(east|west|north|south)bound\b/gi)].map((m) => m[1].toLowerCase()))];
  const dir = (text.match(/\*\*For (\w+)bound Traffic/i)?.[1].toLowerCase() ?? (said.length === 1 ? said[0] : undefined)) as Notice['dir'];
  const why = text.match(/\bdue to\b.*?(?=\s-\s|$)/i)?.[0].trim().toLowerCase() ?? (/campers, trailers/i.test(rule) ? 'not recommended for campers or trailers' : '');
  return { ...(dir && { dir }), level, what, where: where[0].toUpperCase() + where.slice(1), why };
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
  const lines = [...body.matchAll(/<p>([\s\S]*?)<\/p>/g)].map((m) => m[1].replace(/<strong>\s*\[[^\]]*\]\s*<\/strong>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#?\w+;/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
  if (!lines.length) return null; // Nothing understood is not the same as nothing wrong.
  const collect = (keep: (l: string) => boolean) => {
    const seen = new Map<string, Notice>();
    for (const l of lines) {
      const n = !(/no traffic restrictions/i.test(l) && !/closed|chains/i.test(l)) && keep(l) ? read(l) : null; if (!n) continue;
      const k = n.what + n.where.toLowerCase().split(' to ').sort().join(), was = seen.get(k);
      if (!was) seen.set(k, n); else if (was.dir !== n.dir) delete was.dir; // the same notice both ways applies to everyone
    }
    return [...seen.values()].sort((a, b) => rank.indexOf(a.level) - rank.indexOf(b.level));
  };
  const near = (l: string) => NEAR.test(l) || !ANY.test(l), notices = collect(near);
  const bayOnly = BAY.some((x) => x.id === id), valley = LOW[id] && inCounty(LOW[id]); // a Bay road line with no county is shown, not guessed away
  return { id, name, at, level: notices[0]?.level ?? 'clear', notices, low: valley ? collect((l) => bayOnly ? valley.test(l) || !ANY.test(l) : !near(l) && valley.test(l)) : [] };
}
export const ALL = [...ROADS, ...BAY];
/** One road's report. Caltrans is slow in big storms, so it gets a second try. */
export async function fetchRoad(x: { id: string; name: string }): Promise<Road> {
  const once = async () => { const res = await fetch(`https://roads.dot.ca.gov/roadscell.php?roadnumber=${x.id}`, { headers: { 'User-Agent': 'tahoe-weather-site' }, cache: 'no-store', signal: AbortSignal.timeout(12_000) }); if (!res.ok) throw new Error(`road ${x.id} ${res.status}`); const road = parseRoad(await res.text(), x.id, x.name); if (!road) throw new Error(`road ${x.id} unreadable`); return road; };
  return once().catch(once);
}
export const fetchRoads = async () => (await Promise.allSettled(ALL.map(fetchRoad))).map((x) => (x.status === 'fulfilled' ? x.value : null));
/** Reports older than 90 minutes are treated as missing. */
export const fresh = (all: (Road | null)[] | null, id: string, now: number): Road | null => { const r = all?.find((y) => y?.id === id) ?? null; return r && now - Date.parse(r.at) < 90 * 6e4 ? r : null; };
/** A closure at the valley end still stops the drive, so it counts here too. */
const whole = (r: Road | null): Road | null => { const shut = r?.low?.filter((n) => n.level === 'closed') ?? []; return r && shut.length ? { ...r, level: 'closed', notices: [...r.notices.filter((n) => n.level === 'closed'), ...shut, ...r.notices.filter((n) => n.level !== 'closed')] } : r; };
export const current = (all: (Road | null)[] | null, now: number, restrictions?: RoadRestrictions) => ROADS.map((x) => {
  const road = whole(fresh(all, x.id, now)), level = restrictionLevel(restrictions, x.id);
  const live = level && (!road || rank.indexOf(level) < rank.indexOf(road.level)) ? level : undefined;
  return { ...x, road, live, level: live ?? road?.level };
});
export const bayName = (id: string) => [...ROADS, ...BAY].find((x) => x.id === id)!.name;
/** One line for the top of the page. */
export function roadSummary(place: string, all: (Road | null)[] | null, now: number, restrictions?: RoadRestrictions): string {
  const mine = current(all, now, restrictions).filter((x) => ROUTES[place]?.includes(x.id)); if (!mine.length) return 'Check Nevada roads';
  const names = (l: Level) => mine.filter((x) => x.level === l).map((x) => x.name), list = (a: string[]) => a.length > 2 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a.join(' and ');
  const parts = [names('closed').length && `Closure on ${list(names('closed'))}`, names('chains').length && `chain controls on ${list(names('chains'))}`, names('slow').length && `advisory on ${list(names('slow'))}`].filter(Boolean) as string[];
  const missing = mine.filter((x) => !x.level).map((x) => x.name); if (missing.length) parts.push(`no report for ${list(missing)}`);
  const s = parts.join(', ') || `No restrictions reported on ${list(mine.map((x) => x.name))}`; return s[0].toUpperCase() + s.slice(1);
}
export const roadsText = (all: (Road | null)[] | null, now: number, restrictions?: RoadRestrictions) => `${current(all, now, restrictions).map((x) => {
  const detail = x.road ? x.road.notices.map((n) => `${n.what}, ${placeOf(n)}${n.why ? ' ' + n.why : ''}`).join('; ') : x.live ? 'detailed report unavailable' : 'report unavailable';
  return `${x.name}: ${[x.live && `live Caltrans: ${restrictionText(x.live)}`, detail].filter(Boolean).join('; ') || 'no restrictions reported'}`;
}).join('\n')}\nBay and valley end of the drive: ${['80', '50', '580', '205', '5'].map((id) => { const r = fresh(all, id, now); return `${bayName(id)} ${!r ? 'report unavailable' : (r.low ?? []).map((n) => `${n.what}, ${placeOf(n)}`).join('; ') || 'no restrictions reported'}`; }).join(' | ')}\nNevada roads (Mt. Rose Highway NV-431, US-50 east shore, I-80 in Nevada, NV-207): not covered here, see nvroads.com`;
