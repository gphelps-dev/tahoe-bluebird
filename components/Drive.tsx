'use client';
import { useEffect, useState } from 'react';
import { addDays, month, startMonth } from '@/lib/calendar';
import { clock, longDay, midDay } from '@/lib/format';
import { outlook, type Pass } from '@/lib/trip';
import Cams from './Cams';
import RoadMap from './RoadMap';
import type { Feed } from '@/lib/live';
import { CAMS, TOP } from '@/lib/cams';
import Month, { LAST, Step } from './Month';
import { DRIVES, bayName, facing, placeOf, type Level, type Notice, type Road, type Way } from '@/lib/roads';

import { DRIVE_ZONES } from '@/lib/zones';
export type Warn = { event: string; starts: string | null; ends: string | null; zones: string[] };
export type Sky = { snow: string | null; gust: number | null };
const RANK: Level[] = ['closed', 'chains', 'slow', 'clear'];
const SAY: Record<Level, string> = { closed: 'Part of it is closed', chains: 'Chain controls', slow: 'Advisory in place', clear: 'No restrictions reported' };
const worst = (n: Notice[]): Level => RANK.find((l) => n.some((x) => x.level === l)) ?? 'clear';

/** Every route shows its status at once. Tap any number of them for details. The view lives in the address, so it can be shared. */
export default function Drive({ roads, skies, passes, today, alerts, header }: { alerts: Warn[] | null; roads: (Road | null)[]; skies: Record<string, Sky>; passes: Record<string, Pass>; today: string; header: React.ReactNode }) {
  const [way, setWay] = useState<Way>('tahoe'), [via, setVia] = useState<string[]>([]);
  const [day, setDay] = useState(today), [open, setOpen] = useState(false), [allCams, setAllCams] = useState(false), [at, setAt] = useState(startMonth(today));
  const next = addDays(today, 1);
  const live = day <= today, end = month(today, LAST).days.findLast(Boolean)!; // a day left open past midnight falls back to live
  useEffect(() => { const q = new URLSearchParams(location.search), v = q.get('via')?.split(',').filter((x) => DRIVES.some((d) => d.id === x)); if (q.get('to') === 'bay') setWay('bay'); if (v?.length) setVia(v); const d = q.get('day') ?? ''; if (/^\d{4}-\d\d-\d\d$/.test(d) && d > today && d <= end && !Number.isNaN(Date.parse(d))) { setDay(d); setAt((+d.slice(0, 4) - +today.slice(0, 4)) * 12 + +d.slice(5, 7) - +today.slice(5, 7)); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [feed, setFeed] = useState<Feed | null>(null), [down, setDown] = useState(false);
  useEffect(() => {
    let last = 0, busy = false, gone = false;
    const load = async () => {
      setFeed((f) => (f && Date.now() - f.at > 10 * 6e4 ? null : f)); // an old map is worse than none
      if (busy || document.hidden || Date.now() - last < 55_000) return; busy = true;
      try { const r = await fetch('/api/live', { signal: AbortSignal.timeout(25_000) }); if (!r.ok) throw 0; const f = await r.json(); if (!gone) { setFeed(f); setDown(false); } } catch { if (!gone) setDown(true); }
      last = Date.now(); busy = false;
    };
    load(); const t = setInterval(load, 20_000); document.addEventListener('visibilitychange', load);
    return () => { gone = true; clearInterval(t); document.removeEventListener('visibilitychange', load); };
  }, []);
  const ymd = (t: string) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
  // With no end time we only know a warning is in force now.
  const warns = (id: string) => (alerts ?? []).filter((a) => a.zones.some((z) => DRIVE_ZONES[id].includes(z)) && (live || ((!a.starts || ymd(a.starts) <= day) && !!a.ends && ymd(a.ends) >= day)));
  const till = (a: Warn) => `${a.event}${a.ends ? ` until ${new Date(a.ends).toLocaleString('en-US', { timeZone: 'America/Los_Angeles', weekday: 'short', hour: 'numeric' })}` : ''}`;
  const save = (w: Way, v: string[], d = day) => { setWay(w); setVia(v); setDay(d); history.replaceState(null, '', `?to=${w}${v.length ? `&via=${v.join(',')}` : ''}${d > today ? `&day=${d}` : ''}`); };
  const worstOdds = (d: string) => { const all = DRIVES.filter((x) => !x.last).map((x) => outlook(passes[x.at], d)); return !all.length || all.some((x) => !x) ? null : { odds: Math.max(...all.map((x) => x!.odds)), real: all.every((x) => x!.kind === 'forecast') }; };
  const road = (id: string) => roads.find((r) => r?.id === id) ?? null;
  const legs = DRIVES.map((d) => {
    const main = road(d.id), sierra = main && facing(d.id, main.notices, way);
    const bay = d.bay.map((id) => ({ id, name: bayName(id), notices: road(id) && facing(id, road(id)!.low ?? [], way) }));
    const all = [...(sierra ?? []), ...bay.flatMap((b) => b.notices ?? [])], missing = [!main && d.name, ...bay.filter((b) => !b.notices && b.id !== d.id).map((b) => b.name)].filter((x): x is string => !!x);
    const said = worst(all), sign = feed?.roads[d.id], lift = !!sign && RANK.indexOf(sign) < RANK.indexOf(said); // whichever Caltrans source is worse wins
    return { d, sierra, bay, missing, lift, level: lift ? sign : said };
  });
  const and = (a: string[]) => (a.length > 2 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a.join(' and '));
  const asOf = roads.filter((r): r is Road => !!r).map((r) => r.at).sort()[0];
  const notes = (n: Notice[]) => <ul>{n.map((x) => <li key={x.what + placeOf(x)}><b>{x.what}</b>{placeOf(x)}{x.why && `, ${x.why}`}</li>)}</ul>;
  const serious = legs.filter((x) => !x.d.last).flatMap((x) => warns(x.d.id).filter((a) => /warning/i.test(a.event)).map((a) => ({ text: till(a), name: x.d.name }))), warned = [...new Set(serious.map((x) => x.text))].map((text) => ({ text, on: serious.filter((x) => x.text === text).map((x) => x.name) }));
  const watch = (id: string) => { const w = [...new Set(warns(id).map(till))]; return !!w.length && <p className="warnline">{w.join(', ')}</p>; };
  const toggle = (id: string) => save(way, DRIVES.map((x) => x.id).filter((x) => (x === id ? !via.includes(x) : via.includes(x))));
  const row = ({ d, sierra, bay, missing, level, lift }: (typeof legs)[number]) => {
    const open = via.includes(d.id), sky = skies[d.at], o = live ? null : outlook(passes[d.at], day), unsure = level === 'clear' && !!missing.length;
    const shutNow = !live && level === 'closed' && day <= addDays(today, 3); // a closure tonight often outlasts the night
    const say = live ? (unsure ? 'Report incomplete' : SAY[level]) : o?.kind === 'typical' ? `${o.say} this time of year` : o ? `${shutNow ? 'Closed now. ' : ''}${o.say}${o.odds >= 0.25 ? `, ${o.amount}` : ''}` : 'No outlook yet';
    const tone = shutNow ? 'closed' : live ? (unsure ? 'slow' : level) : o?.kind === 'forecast' ? (o.odds >= 0.6 ? 'chains' : o.odds >= 0.25 ? 'slow' : 'clear') : 'clear';
    const hills = <div key="s"><h3>{d.last ? 'Where' : 'Mountains'}</h3>{!sierra ? <p>No current report. Check QuickMap.</p> : sierra.length ? notes(sierra) : <p>No restrictions reported.</p>}</div>;
    const flat = !!bay.length && <div key="b"><h3>Bay and valley: {bay.map((b) => b.name).join(', ')}</h3>{bay.some((b) => b.notices?.length) ? bay.map((b) => !!b.notices?.length && <div key={b.id}>{bay.length > 1 && <b>{b.name}</b>}{notes(b.notices)}</div>) : bay.every((b) => b.notices) && <p>No restrictions reported.</p>}</div>;
    return <li key={d.id} className={tone}><button type="button" aria-expanded={open} onClick={() => toggle(d.id)}><span><b>{d.name}</b>{d.over}</span><strong>{say}</strong></button>
      {open && <div className="more">{watch(d.id)}
        {live ? <>{lift && <p><b>Caltrans road signs show {level === 'closed' ? 'a closure' : 'chain controls'}.</b> See the map.</p>}{!!missing.length && <p>No current report for {and(missing)}.</p>}{way === 'tahoe' ? [flat, hills] : [hills, flat]}
          {sky?.snow ? <p className="sky">Next 24 hours at {d.near}: {sky.snow}{sky.gust != null && `, gusts of ${Math.round(sky.gust)} mph or more`}.</p> : <p className="sky">The 24-hour forecast could not be loaded.</p>}</>
          : <>{o && <p>{o.detail} {o.kind === 'forecast' ? 'Forecast' : 'Typical, not a forecast,'} for {d.near}.</p>}<p>Right now: {(unsure ? 'report incomplete' : SAY[level].toLowerCase())}. {'Nobody can predict closures, so check again that day.'}</p></>}</div>}</li>; };
  const local = legs.filter((x) => x.d.last);
  return <>
    <div className="trip">{header}<div className="in">
      <h1>{way === 'tahoe' ? 'Driving to Tahoe' : 'Driving to the Bay'}</h1>
      <div className="leave"><div className="seg" role="group" aria-label="Direction"><button aria-pressed={way === 'tahoe'} onClick={() => save('tahoe', via)}>To Tahoe</button><button aria-pressed={way === 'bay'} onClick={() => save('bay', via)}>To the Bay</button></div>
        <div className="seg" role="group" aria-label="Day you leave"><button type="button" aria-pressed={live} onClick={() => { save(way, via, today); setOpen(false); }}>Today</button><button type="button" aria-pressed={day === next} onClick={() => { save(way, via, next); setOpen(false); }}>Tomorrow</button><button type="button" className="date" aria-pressed={!live && day !== next} aria-expanded={open} onClick={() => setOpen(!open)}>{!live && day !== next ? midDay(day) : 'Pick a day'}</button></div></div>
      {open && <div className="whencal"><Step today={today} at={at} go={setAt} /><Month today={today} at={at} sel={live ? today : day} cell={worstOdds} pick={(d) => { save(way, via, d); setOpen(false); }} label="snow" /><p className="note">Chance of an inch or more on the snowiest of the three main routes.</p></div>}
      {alerts === null ? <p className="warned">Official warnings could not be loaded. <a href="https://www.weather.gov/rev/">Check weather.gov</a>.</p> : !!warned.length && <p className="warned"><b>{and(warned.map((w) => w.text))}</b>. Avoid travel if you can.</p>}
      <h2>{live ? 'Routes right now' : `Routes on ${longDay(day)}`}</h2>
      <ul className="routes" aria-live="polite">{legs.filter((x) => !x.d.last).map(row)}</ul>
      <h2>Crashes and closures right now</h2>
      <RoadMap feed={feed} down={down} />
      <h2>Cameras right now</h2>
      <Cams cams={allCams ? [...TOP, ...CAMS.filter((c) => !TOP.includes(c))] : TOP} />
      <button type="button" className="morecams" aria-expanded={allCams} onClick={() => setAllCams(!allCams)}>{allCams ? 'Show fewer cameras' : 'Show all cameras'}</button>
      <p className="note">Caltrans pictures, usually a minute or two old. Tap one to enlarge it. A clear picture shows one spot, not the whole road.</p>
      <h2>Roads near the lake</h2>
      <ul className="routes">{local.map(row)}</ul>
      <p className="note">Tap a road for details. {asOf ? `Caltrans report, ${clock(asOf)}. ` : ''}No restrictions reported does not mean safe: check <a href="https://quickmap.dot.ca.gov/">QuickMap</a> right before you leave. California roads only, and truck-only rules are left out. For Mt. Rose Highway, the east shore and Reno, check <a href="https://www.nvroads.com/">nvroads.com</a>.</p>
    </div></div>
  </>;
}
