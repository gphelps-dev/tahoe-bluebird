import type { Site } from './data.ts';
import { localTo, nextBluebird, whiteout } from './engine.ts';
import { inches, longDay, pct } from './format.ts';
import { HOME, PLACES, pathFor } from './places.ts';
import { current, restrictionText, ROUTES } from './roads.ts';

export const SITE = 'https://tahoebluebird.com';
export type Answer = { q: string; a: string };
const stamp = (iso: string | number) => new Date(iso).toLocaleString('en-US', { timeZone: 'America/Los_Angeles', month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' Pacific';
/** Short answers that stand alone when quoted. Anything live carries its time, because quotes outlive the weather. */
export function answers(site: Site, id: string, now: number): Answer[] {
  const k = PLACES.findIndex((p) => p.id === id), p = PLACES[k], f = site.places[k], at = `${p.kind === 'town' ? 'in' : 'at'} ${p.name}`;
  const local = localTo(id, site.ground, site.alerts), v = whiteout(local.ground, local.alerts, now), next = nextBluebird(f.days);
  const top = PLACES.map((x, i) => ({ x, s: site.places[i].snow7 })).filter(({ x }) => x.kind === 'resort').sort((a, b) => b.s.mid - a.s.mid);
  const mine = current(site.roads, now, site.liveRoads).filter((r) => ROUTES[id]?.includes(r.id) && r.level);
  // Never shorten this list: leaving out a closure would read as an open road.
  const detail = mine.map((r) => {
    const notices = r.road?.notices.map((n) => `${n.what[0].toLowerCase()}${n.what.slice(1)} ${n.dir ? `${n.dir}bound ` : ''}${/^(at|between) /i.test(n.where) ? n.where[0].toLowerCase() + n.where.slice(1) : `from ${n.where}`}`) ?? [];
    if (r.live) notices.unshift(`live feed: ${restrictionText(r.live)}${r.road ? '' : ' (detailed report unavailable)'}`);
    return `${r.name}: ${notices.join('; ') || 'no restrictions reported'}`;
  }).join('. ');
  const roadAt = mine.some((r) => r.live) ? now : mine[0]?.road?.at ?? now;
  const missing = (ROUTES[id] ?? []).length - mine.length;
  const long = (s: string) => s.replace(/ in$/, ' inches');
  return [
    { q: `How much snow will ${p.name} get this week?`, a: f.snow7.hi < 0.5 ? `No measurable snow is expected ${at} over the next seven days, as of ${stamp(site.at)}.` : `${p.name} is forecast to get ${long(inches(f.snow7))} of snow over seven days at ${p.ft.toLocaleString('en-US')} ft, most likely about ${Math.round(f.snow7.mid)}. Forecast updated ${stamp(site.at)}.` },
    { q: `What are the road conditions to ${p.name}?`, a: mine.length ? `As of ${stamp(roadAt)}, Caltrans reports: ${detail}. ${missing ? 'Some roads on this route have no current report. ' : ''}Check Caltrans QuickMap before driving.` : ROUTES[id]?.length ? 'The Caltrans report is not available right now. Check Caltrans QuickMap before driving.' : `${p.name} is reached on Nevada roads. Check nvroads.com for closures and chain requirements.` },
    { q: id === 'reno' ? 'Is it a whiteout in Reno right now?' : 'Is it a whiteout in Tahoe right now?', a: `As of ${stamp(now)}: ${v.title.replace(/\.$/, '')}. ${v.why}` },
    { q: `When is the next bluebird day ${at}?`, a: `${next.likely ? 'The next likely bluebird day' : 'No day in the next two weeks has better than even odds. The best chance'} ${at} is ${longDay(next.day.date)}, at ${pct(next.day.pBluebird)}. Forecast updated ${stamp(site.at)}.` },
    { q: 'Which Tahoe resort gets the most snow this week?', a: top[0].s.hi < 0.5 ? `None of the resorts we track is expected to get measurable snow this week, as of ${stamp(site.at)}.` : `${top[0].x.name} leads the ${top.length} resorts we track, with ${long(inches(top[0].s))} forecast over seven days. ${top[1].x.name} is next with ${long(inches(top[1].s))}. Forecast updated ${stamp(site.at)}.` },
    { q: 'What is a bluebird day?', a: 'A bluebird day is a clear, calm day, often right after a storm. Tahoe Bluebird counts a day as bluebird when it is dry, averages under 30% cloud and has gusts under 30 mph.' },
  ];
}
/** Structured data. The answers are the same text visitors see on the page. */
export function schema(site: Site, id: string, qa: Answer[]) {
  const p = PLACES.find((x) => x.id === id)!, url = SITE + pathFor(id);
  return { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebSite', '@id': `${SITE}/#site`, url: `${SITE}/`, name: 'Tahoe Bluebird', description: 'Free Lake Tahoe and Reno snow forecasts, road conditions and whiteout checks.', inLanguage: 'en-US' },
    { '@type': 'FAQPage', '@id': `${url}#page`, url, name: `${p.name} snow forecast and road conditions`, isPartOf: { '@id': `${SITE}/#site` }, dateModified: site.at, inLanguage: 'en-US',
      about: { '@type': p.kind === 'resort' ? 'SkiResort' : p.kind === 'pass' ? 'Mountain' : 'City', name: p.name, geo: { '@type': 'GeoCoordinates', latitude: p.lat, longitude: p.lon } },
      mainEntity: qa.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
    ...(id === HOME ? [] : [{ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Tahoe Bluebird', item: `${SITE}/` }, { '@type': 'ListItem', position: 2, name: p.name, item: url }] }]),
  ] };
}
