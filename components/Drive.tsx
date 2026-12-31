'use client';
import { useEffect, useState } from 'react';
import { addDays, month, startMonth } from '@/lib/calendar';
import { clock, longDay, midDay } from '@/lib/format';
import { outlook, type Pass } from '@/lib/trip';
import Month, { LAST, Step } from './Month';
import { DRIVES, bayName, facing, placeOf, type Level, type Notice, type Road, type Way } from '@/lib/roads';

export type Sky = { snow: number; gust: number } | null;
const MAIN = DRIVES.filter((d) => !d.last).map((d) => d.id), RANK: Level[] = ['closed', 'chains', 'slow', 'clear'];
const SAY: Record<Level, string> = { closed: 'Closure on this route', chains: 'Chain controls', slow: 'Advisory in place', clear: 'No restrictions reported' };
const worst = (n: Notice[]): Level => RANK.find((l) => n.some((x) => x.level === l)) ?? 'clear';

/** Pick a direction and any number of routes. The choice lives in the address, so it can be shared. */
export default function Drive({ roads, skies, passes, today, header }: { roads: (Road | null)[]; skies: Record<string, Sky>; passes: Record<string, Pass>; today: string; header: React.ReactNode }) {
  const [way, setWay] = useState<Way>('tahoe'), [via, setVia] = useState<string[]>(MAIN);
  const [day, setDay] = useState(today), [open, setOpen] = useState(false), [at, setAt] = useState(startMonth(today));
  const live = day <= today, end = month(today, LAST).days.findLast(Boolean)!; // a day left open past midnight falls back to live
  useEffect(() => { const q = new URLSearchParams(location.search), v = q.get('via')?.split(',').filter((x) => DRIVES.some((d) => d.id === x)); if (q.get('to') === 'bay') setWay('bay'); if (v?.length) setVia(v); const d = q.get('day') ?? ''; if (/^\d{4}-\d\d-\d\d$/.test(d) && d > today && d <= end && !Number.isNaN(Date.parse(d))) { setDay(d); setAt((+d.slice(0, 4) - +today.slice(0, 4)) * 12 + +d.slice(5, 7) - +today.slice(5, 7)); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const save = (w: Way, v: string[], d = day) => { setWay(w); setVia(v); setDay(d); history.replaceState(null, '', `?to=${w}&via=${v.join(',')}${d > today ? `&day=${d}` : ''}`); };
  const worstOdds = (d: string) => { const all = DRIVES.filter((x) => via.includes(x.id)).map((x) => outlook(passes[x.at], d)); return !all.length || all.some((x) => !x) ? null : { odds: Math.max(...all.map((x) => x!.odds)), real: all.every((x) => x!.kind === 'forecast') }; };
  const road = (id: string) => roads.find((r) => r?.id === id) ?? null;
  const legs = DRIVES.filter((d) => via.includes(d.id)).map((d) => {
    const main = road(d.id), sierra = main && facing(d.id, main.notices, way);
    const bay = d.bay.map((id) => ({ id, name: bayName(id), notices: road(id) && facing(id, road(id)!.low ?? [], way) }));
    const all = [...(sierra ?? []), ...bay.flatMap((b) => b.notices ?? [])], missing = [!main && d.name, ...bay.filter((b) => !b.notices && b.id !== d.id).map((b) => b.name)].filter((x): x is string => !!x);
    return { d, sierra, bay, missing, level: worst(all) };
  });
  const list = (l: Level) => legs.filter((x) => x.level === l).map((x) => x.d.name), and = (a: string[]) => (a.length > 2 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a.join(' and '));
  const gone = legs.filter((x) => x.missing.length).map((x) => x.d.name);
  const says = [list('closed').length && `Closures on ${and(list('closed'))}.`, list('chains').length && `Chain controls on ${and(list('chains'))}.`, list('slow').length && `Advisories on ${and(list('slow'))}.`, gone.length && `Some reports are missing for ${and(gone)}.`].filter(Boolean).join(' ');
  const asOf = roads.filter((r): r is Road => !!r).map((r) => r.at).sort()[0];
  const notes = (n: Notice[]) => <ul>{n.map((x) => <li key={x.what + placeOf(x)}><b>{x.what}</b>{placeOf(x)}{x.why && `, ${x.why}`}</li>)}</ul>;
  const ahead = legs.map((x) => ({ name: x.d.name, o: outlook(passes[x.d.at], day) })), snowy = ahead.filter((x) => x.o && x.o.odds >= 0.6).map((x) => x.name), maybe = ahead.filter((x) => x.o && x.o.odds >= 0.25 && x.o.odds < 0.6).map((x) => x.name), typical = ahead.some((x) => x.o?.kind === 'typical');
  const plan = ahead.every((x) => !x.o) ? 'No outlook for this day yet.' : typical ? 'Too far out to forecast. Here is what is typical.' : [snowy.length && `Snow likely on ${and(snowy)}.`, maybe.length && `Snow possible on ${and(maybe)}.`].filter(Boolean).join(' ') || 'Snow unlikely on these routes.';
  const pick = (title: string, last: boolean) => <fieldset className="via"><legend>{title}</legend><div>{DRIVES.filter((d) => !!d.last === last).map((d) => <label key={d.id}><input type="checkbox" checked={via.includes(d.id)} onChange={() => save(way, DRIVES.map((x) => x.id).filter((x) => (x === d.id ? !via.includes(x) : via.includes(x))))} /><span><b>{d.name}</b><small>{d.over}</small></span></label>)}</div></fieldset>;
  return <>
    <div className="trip">{header}<div className="in">
      <h1>{way === 'tahoe' ? 'Driving to Tahoe' : 'Driving to the Bay'}</h1>
      <p className="lede" aria-live="polite">{!legs.length ? 'Pick at least one route.' : live ? says || 'No restrictions reported on these routes.' : `${longDay(day)}: ${plan[0].toLowerCase()}${plan.slice(1)}`}</p>
      <div className="seg" role="group" aria-label="Direction"><button aria-pressed={way === 'tahoe'} onClick={() => save('tahoe', via)}>To Tahoe</button><button aria-pressed={way === 'bay'} onClick={() => save('bay', via)}>To the Bay</button></div>
      <div className="when"><button type="button" aria-expanded={open} onClick={() => setOpen(!open)}><span>Leaving</span><b>{live ? 'Today' : midDay(day)}</b></button><button type="button" onClick={() => { save(way, via, live ? addDays(today, 1) : today); setOpen(false); }}>{live ? 'Tomorrow' : 'Back to today'}</button></div>
      {open && <div className="whencal"><Step today={today} at={at} go={setAt} /><Month today={today} at={at} sel={live ? today : day} cell={worstOdds} pick={(d) => { save(way, via, d); setOpen(false); }} label="snow" /><p className="note">Chance of an inch or more on the snowiest route you picked.</p></div>}
      {pick('Ways over the mountains, pick any', false)}{pick('Last stretch', true)}
    </div></div>
    <section className="band"><div className="legs">{legs.map(({ d, sierra, bay, missing, level }) => {
      const sky = skies[d.at], hills = <div key="s"><h3>{d.last ? d.over : 'Mountains'}</h3>{!sierra ? <p>No current report. Check QuickMap.</p> : sierra.length ? notes(sierra) : <p>No restrictions reported.</p>}</div>;
      const flat = !!bay.length && <div key="b"><h3>Bay and valley: {bay.map((b) => b.name).join(', ')}</h3>{bay.some((b) => b.notices?.length) ? bay.map((b) => !!b.notices?.length && <div key={b.id}>{bay.length > 1 && <b>{b.name}</b>}{notes(b.notices)}</div>) : bay.every((b) => b.notices) && <p>No restrictions reported.</p>}</div>;
      const o = live ? null : outlook(passes[d.at], day);
      if (!live) return <article key={d.id} className={`leg ${o?.kind === 'forecast' ? (o.odds >= 0.6 ? 'chains' : o.odds >= 0.25 ? 'slow' : '') : ''}`}><h2>{d.name}</h2><p>{d.over}</p>
        <p className="say">{o?.say ?? 'No outlook yet'}</p>{o && <p>{o.detail}</p>}{o && <p className="from">{o.kind === 'forecast' ? 'Forecast' : 'Typical, not a forecast'} for {d.near}</p>}
        <h3>Right now</h3><p>{level === 'clear' && missing.length ? 'Report incomplete' : SAY[level]}</p></article>;
      return <article key={d.id} className={`leg ${level === 'clear' && missing.length ? '' : level}`}><h2>{d.name}</h2><p>{d.over}</p>
        <p className="say">{level === 'clear' && missing.length ? 'Report incomplete' : SAY[level]}</p>
        {!!missing.length && <p>No current report for {and(missing)}.</p>}
        {way === 'tahoe' ? [flat, hills] : [hills, flat]}
        {sky && <p className="sky">Next 24 hours at {d.near}: {sky.snow < 0.5 ? 'little or no snow' : `about ${Math.round(sky.snow)} in of snow`}, gusts to {Math.round(sky.gust)} mph.</p>}
      </article>; })}</div>
      {!live && <p className="note">Closures and chain controls are only known on the day. Check again before you leave.</p>}
      <p className="note">{asOf ? `Caltrans report, ${clock(asOf)}. ` : ''}California roads only. For Mt. Rose Highway, the east shore and Reno, check <a href="https://www.nvroads.com/">nvroads.com</a>. No restrictions reported does not mean safe: check <a href="https://quickmap.dot.ca.gov/">QuickMap</a> right before you leave.</p></section>
  </>;
}
