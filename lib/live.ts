import map from './map.json' with { type: 'json' };
import type { Direction, Restriction, RoadRestrictions } from './roads.ts';
/** Live road events for the map: CHP incidents, Caltrans closures and chain controls. */
export type Pt = [number, number];
export type Kind = 'closed' | 'crash' | 'hazard' | 'lane';
export type Event = { id: string; kind: Kind; title: string; where: string; road: string; at: string | null; p: Pt; path?: Pt[]; dir?: Direction };
export type Feed = { at: number; events: Event[]; chains: Pt[]; roads: Record<string, Restriction['level']>; restrictions: RoadRestrictions; missing: string[] };
export const W = map.w, H = map.h, LAKE = map.lake as Pt[], ROADS = map.roads as unknown as Record<string, Pt[]>;
export const at = (lat: number, lon: number): Pt => [Math.round((lon + 121.15) * 543.9 * 10) / 10, Math.round((39.56 - lat) * 700 * 10) / 10];
const inside = ([x, y]: Pt) => x >= 0 && y >= 0 && x <= W && y <= H;
const NAME: Record<string, string> = { '80': 'I-80', '50': 'US-50', '580': 'I-580', '431': 'Mt. Rose Highway', '40': 'Old Donner Pass Road' };
export const roadName = (r: string) => NAME[r] ?? `Hwy ${r.replace(/\D/g, '')}`;
const lines = (r: string) => Object.keys(ROADS).filter((k) => k.replace(/\D/g, '') === r).map((k) => ROADS[k]);
/** Nearest spot on a line: how far along it, how far off it, and where. */
function snap(line: Pt[], [x, y]: Pt) {
  let best = { i: 0, d: Infinity, p: line[0] };
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, ay] = line[i], dx = line[i + 1][0] - ax, dy = line[i + 1][1] - ay, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)) : 0;
    const p: Pt = [ax + dx * t, ay + dy * t], d = Math.hypot(p[0] - x, p[1] - y); if (d < best.d) best = { i: i + t, d, p };
  }
  return best;
}
export const onPath = (path: Pt[], p: Pt) => snap(path, p).d < 5;
const len = (p: Pt[]) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
const mid = (p: Pt[]): Pt => { let h = len(p) / 2; for (let i = 1; i < p.length; i++) { const d = len([p[i - 1], p[i]]); if (d >= h && d) return [p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * h) / d, p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * h) / d]; h -= d; } return p[0]; };
/** The stretch of a road between two points, or null when it does not follow one of our roads. */
export function stretch(road: string, a: Pt, b: Pt): Pt[] | null {
  for (const l of lines(road)) { let s = snap(l, a), e = snap(l, b); if (s.d > 8 || e.d > 8) continue; if (s.i > e.i) [s, e] = [e, s]; const out = [s.p, ...l.slice(Math.floor(s.i) + 1, Math.ceil(e.i)), e.p].map(([x, y]): Pt => [Math.round(x), Math.round(y)]); return len(out) >= 3 ? out : null; }
  return null;
}
export const nearest = (p: Pt) => Object.entries(ROADS).map(([k, l]) => ({ road: k.replace(/\D/g, ''), d: snap(l, p).d })).sort((a, b) => a.d - b.d)[0];
/** Pacific wall-clock time to an instant, in summer and winter. */
export function pacific(day: string, time: string): number {
  for (const z of ['-08:00', '-07:00']) { const d = new Date(`${day}T${time}${z}`); if (!Number.isNaN(+d) && d.toLocaleString('sv-SE', { timeZone: 'America/Los_Angeles' }) === `${day} ${time}`) return +d; }
  return NaN;
}

const SKIP = /snow information|chains?-|chain control|assist (with|ct)|missing|silver|amber|traffic signals|request caltrans|escort|traffic advisory/i;
const CRASH: [RegExp, string][] = [[/1144|fatal/i, 'Serious crash'], [/1179/, 'Crash, ambulance sent'], [/1180|major inj/i, 'Crash with major injuries'], [/1181|minor inj/i, 'Crash with minor injuries'], [/1182|no inj/i, 'Crash, no injuries reported'], [/collision|1183|hit and run/i, 'Crash, injuries unknown']];
const OTHER: [RegExp, Kind, string][] = [[/closure/i, 'closed', 'Road or ramp closed'], [/slide/i, 'hazard', 'Mud, dirt or rock on the road'], [/flood/i, 'hazard', 'Flooded road'], [/sig alert/i, 'hazard', 'Major delay'], [/animal/i, 'hazard', 'Animal on the road'], [/wind/i, 'hazard', 'High wind'], [/fog/i, 'hazard', 'Fog'], [/fire/i, 'hazard', 'Fire near the road'], [/hazard/i, 'hazard', 'Hazard on the road'], [/weather/i, 'hazard', 'Bad road conditions']];
const DIR: Record<string, string> = { E: 'eastbound', W: 'westbound', N: 'northbound', S: 'southbound' }, SIDE: Record<string, string> = { E: 'east', W: 'west', N: 'north', S: 'south' };
/** Dispatcher shorthand in plain words: "WB JWO Blue Canyon" is "westbound, just west of Blue Canyon". */
export const plain = (s: string) => s.replace(/\*+/g, ' ').replace(/\b([EWNS])B\b/gi, (_, d) => `${DIR[d.toUpperCase()]} `).replace(/\bJ([EWNS])O\b/gi, (_, d) => `just ${SIDE[d.toUpperCase()]} of`).replace(/\b(I|US|SR|CR)-?(\d+)\b(?:\s+([EWNS])\b)?/gi, (_, k, n, d) => `${/^cr$/i.test(k) ? 'County Road ' + n : roadName(String(+n))}${d ? ' ' + DIR[d.toUpperCase()] : ''}`).replace(/\bOfr\b/gi, 'exit').replace(/\bOnr\b/gi, 'on-ramp').replace(/\s*\/\s*/g, ' at ').replace(/\b[A-Z]{3,}\b/g, (x) => x[0] + x.slice(1).toLowerCase()).replace(/\bRD\b/g, 'Rd').replace(/(bound)\s+(just)/, '$1, $2').replace(/\s+/g, ' ').trim();
export function parseChp(xml: string): Event[] {
  const get = (b: string, k: string) => (b.match(new RegExp(`<${k}>"([\\s\\S]*?)"</${k}>`))?.[1] ?? '').replace(/&amp;/g, '&').trim();
  return [...xml.matchAll(/<Log ID = "([^"]+)">([\s\S]*?)<\/Log>/g)].flatMap(([, id, b]): Event[] => {
    const type = get(b, 'LogType'), ll = get(b, 'LATLON').split(':').map(Number); if (!type || SKIP.test(type) || !(ll[0] > 0)) return [];
    const p = at(ll[0] / 1e6, -ll[1] / 1e6); if (!inside(p)) return [];
    const n = nearest(p); if (n.d > 5) return [];
    const crash = CRASH.find(([r]) => r.test(type)), other = OTHER.find(([r]) => r.test(type)), kind: Kind = crash ? 'crash' : other?.[1] ?? 'hazard';
    const m = get(b, 'LogTime').match(/^(\w{3})\s+(\d+)\s+(\d{4})\s+(\d+):(\d\d)([AP])M/), mo = m ? 'JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(m[1]) / 3 + 1 : 0;
    const t = m ? pacific(`${m[3]}-${String(mo).padStart(2, '0')}-${m[2].padStart(2, '0')}`, `${String((+m[4] % 12) + (m[6] === 'P' ? 12 : 0)).padStart(2, '0')}:${m[5]}:00`) : NaN;
    const loc = get(b, 'Location'), said = /^\d+ /.test(loc) ? '' : plain(loc), name = roadName(n.road), where = !said ? `Near ${name}` : said.includes(name) ? said : `Near ${name}, ${said}`;
    return [{ id, kind, title: crash?.[1] ?? other?.[2] ?? 'Incident reported', where: where[0].toUpperCase() + where.slice(1), road: n.road, at: Number.isNaN(t) ? null : new Date(t).toISOString(), p }];
  });
}
type J = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const num = (r: string) => String(r).replace(/\D/g, '');
function direction(s: string): Direction | undefined {
  const d = s.toLowerCase().trim();
  if (d === 'east' || d === 'e') return 'east';
  if (d === 'west' || d === 'w') return 'west';
  if (d === 'north' || d === 'n') return 'north';
  if (d === 'south' || d === 's') return 'south';
}
const bound = (dir?: Direction) => dir ? `, ${dir}bound` : '';
function addRestriction(restrictions: RoadRestrictions, road: string, level: Restriction['level'], dir?: Direction) {
  const list = restrictions[road] ??= [], i = list.findIndex((n) => n.dir === dir);
  if (i === -1) list.push({ level, dir });
  else if (level === 'closed') list[i] = { level, dir };
}
export function combineRestrictions(closures: Event[], signs: RoadRestrictions = {}): RoadRestrictions {
  const restrictions = Object.fromEntries(Object.entries(signs).map(([road, list]) => [road, [...list]]));
  for (const e of closures) if (e.kind === 'closed') addRestriction(restrictions, e.road, 'closed', e.dir);
  return restrictions;
}
/** When a Caltrans file was last written, from its newest record. */
export const stamp = (data: J[], key: string) => Math.max(0, ...data.map((x) => pacific(x[key].recordTimestamp.recordDate, x[key].recordTimestamp.recordTime)).filter((n) => !Number.isNaN(n)));
/** Closures and lane closures that have started and not ended. */
export function parseLcs(data: J[]): Event[] {
  return data.flatMap(({ lcs: { location: l, closure: c, index } }: J): Event[] => {
    if (c.code1097.isCode1097 !== 'true' || c.code1098.isCode1098 === 'true' || c.code1022.isCode1022 === 'true' || /ramp|rest area|connector|surface|shoulder/i.test(c.facility)) return [];
    const road = num(l.begin.beginRoute), a = at(+l.begin.beginLatitude, +l.begin.beginLongitude), b = at(+l.end.endLatitude, +l.end.endLongitude), full = /full/i.test(c.typeOfClosure);
    if (!lines(road).length || !inside(a) || (!full && /^\s*\w*shoulder\w*\s*$/i.test(c.lanesClosed))) return [];
    const path = inside(b) ? stretch(road, a, b) : null, from = l.begin.beginLocationName, to = l.end.endLocationName, why = c.typeOfWork ? `, ${String(c.typeOfWork).toLowerCase()}` : '', dir = direction(String(l.travelFlowDirection));
    if (!path && nearest(a).d > 8) return [];
    return [{ id: index, kind: full ? 'closed' : 'lane', title: full ? `${roadName(road)} closed` : `${roadName(road)} lane closed`, where: `${from}${to && to !== from && path ? ` to ${to}` : ''}${bound(dir)}${why}`, road, dir, at: c.code1097.code1097Timestamp.code1097Epoch ? new Date(+c.code1097.code1097Timestamp.code1097Epoch * 1000).toISOString() : null, p: path ? mid(path) : a, ...(path && { path }) }];
  });
}
const tidy = (s: string) => (s === s.toUpperCase() ? s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace(/'S\b/, "'s").replace(/\bWo\b/, 'west of').replace(/\bOf\b/g, 'of').replace(/\bMiles\b/, 'miles') : s);
/** "Caples Lake - Carson Pass" to "Red Lake Creek - Carson Pass" reads better with the shared part once. */
const span = (a: string, b: string) => { const [x, s] = a.split(' - '), [y, t] = b.split(' - '); return s && s === t ? `${x} to ${y} (${s})` : `${a} to ${b}`; };
/** Chain control signs: which are on, and which say the road is closed or traffic is held. */
export function parseCc(data: J[]): { events: Event[]; chains: Pt[]; restrictions: RoadRestrictions } {
  const signs = data.flatMap(({ cc: c }: J) => { const p = at(+c.location.latitude, +c.location.longitude), s = c.statusData; return !inside(p) ? [] : [{ p, road: num(c.location.route), dir: direction(String(c.location.direction)), name: tidy(c.location.locationName), code: String(s.status), at: pacific(s.statusTimestamp.statusDate, s.statusTimestamp.statusTime), id: c.index as string }]; });
  const restrictions: RoadRestrictions = {}, chains: Pt[] = [], events: Event[] = [];
  const note = (s: (typeof signs)[number], level: Restriction['level']) => addRestriction(restrictions, s.road, level, s.dir);
  for (const s of signs.filter((x) => /^R-?[123]$/.test(x.code))) { if (nearest(s.p).d < 8) { chains.push(s.p); note(s, 'chains'); } }
  const shut = signs.filter((x) => /closed|^RC$/i.test(x.code)), when = (n: number) => (Number.isNaN(n) ? null : new Date(n).toISOString());
  const point = (s: (typeof signs)[number], title: string) => events.push({ id: s.id + s.code, kind: 'closed', title, where: s.name + bound(s.dir), road: s.road, dir: s.dir, at: when(s.at), p: s.p });
  for (const road of new Set(shut.map((s) => s.road))) {
    for (const s of shut) if (s.road === road && nearest(s.p).d < 8) note(s, 'closed'); // Monitor Pass is Hwy 89 too, but closes every winter
    // A sign closing the road ahead opens a stretch, and the next one facing back ends it, like brackets.
    const l = lines(road).find((x) => shut.some((s) => s.road === road && snap(x, s.p).d < 8)), mine = shut.filter((s) => s.road === road);
    const on = l ? mine.filter((s) => s.dir && snap(l, s.p).d < 8).map((s) => ({ s, i: snap(l, s.p).i, open: (s.dir === 'east' && l.at(-1)![0] > l[0][0]) || (s.dir === 'south' && l.at(-1)![1] > l[0][1]) })).sort((a, b) => a.i - b.i || +a.open - +b.open) : [];
    const stack: typeof on = [], spans: [(typeof on)[number], (typeof on)[number], Pt[]][] = [];
    for (const x of on) { if (x.open) stack.push(x); else { const o = stack.pop(), path = o && stretch(road, o.s.p, x.s.p); if (o && path && len(path) < 200) spans.push([o, x, path]); else { if (o) point(o.s, `${roadName(road)} closed`); point(x.s, `${roadName(road)} closed`); } } }
    for (const x of stack) point(x.s, `${roadName(road)} closed`);
    for (const [a, b, path] of spans.filter(([a, b]) => !spans.some(([c, d]) => c !== a && c.i <= a.i && d.i >= b.i))) events.push({ id: a.s.id + b.s.id, kind: 'closed', title: `${roadName(road)} closed`, where: span(a.s.name, b.s.name), road, at: when(Math.max(a.s.at, b.s.at)), p: mid(path), path });
    for (const s of mine.filter((s) => !on.some((o) => o.s === s))) if (road === '40' || nearest(s.p).d < 8) point(s, `${roadName(road)} closed`);
  }
  for (const s of signs.filter((x) => x.code === 'HT')) { note(s, 'closed'); point(s, `${roadName(s.road)} traffic held`); }
  return { events, chains, restrictions };
}
/** One list, worst first. The same closure from two sources is shown once. */
export function merge(lcs: Event[], cc: Event[], chp: Event[]): Event[] {
  const dup = (e: Event) => lcs.some((l) => l.kind === 'closed' && l.road === e.road && l.path && (e.path ?? [e.p]).every((q) => snap(l.path!, q).d < 8));
  // Main-road closures, then crashes, then everything else.
  const rank = (e: Event) => (e.kind === 'closed' ? (/^(80|50)$/.test(e.road) ? 0 : ROADS[e.road] || e.road === '89' ? 2 : 3) : e.kind === 'crash' ? 1 : e.kind === 'hazard' ? 4 : 5), all = [...lcs, ...cc.filter((e) => !dup(e)), ...chp];
  return all.sort((a, b) => rank(a) - rank(b) || +!!b.path - +!!a.path || (b.at ?? '').localeCompare(a.at ?? ''));
}
