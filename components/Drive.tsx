'use client';
import { useEffect, useState } from 'react';
import { clock } from '@/lib/format';
import { DRIVES, bayName, facing, placeOf, type Level, type Notice, type Road, type Way } from '@/lib/roads';

export type Sky = { snow: number; gust: number } | null;
const MAIN = DRIVES.filter((d) => !d.last).map((d) => d.id), RANK: Level[] = ['closed', 'chains', 'slow', 'clear'];
const SAY: Record<Level, string> = { closed: 'Closure on this route', chains: 'Chain controls', slow: 'Advisory in place', clear: 'No restrictions reported' };
const worst = (n: Notice[]): Level => RANK.find((l) => n.some((x) => x.level === l)) ?? 'clear';

/** Pick a direction and any number of routes. The choice lives in the address, so it can be shared. */
export default function Drive({ roads, skies, header }: { roads: (Road | null)[]; skies: Record<string, Sky>; header: React.ReactNode }) {
  const [way, setWay] = useState<Way>('tahoe'), [via, setVia] = useState<string[]>(MAIN);
  useEffect(() => { const q = new URLSearchParams(location.search), v = q.get('via')?.split(',').filter((x) => DRIVES.some((d) => d.id === x)); if (q.get('to') === 'bay') setWay('bay'); if (v?.length) setVia(v); }, []);
  const save = (w: Way, v: string[]) => { setWay(w); setVia(v); history.replaceState(null, '', `?to=${w}&via=${v.join(',')}`); };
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
  const at = roads.filter((r): r is Road => !!r).map((r) => r.at).sort()[0];
  const notes = (n: Notice[]) => <ul>{n.map((x) => <li key={x.what + placeOf(x)}><b>{x.what}</b>{placeOf(x)}{x.why && `, ${x.why}`}</li>)}</ul>;
  const pick = (title: string, last: boolean) => <fieldset className="via"><legend>{title}</legend><div>{DRIVES.filter((d) => !!d.last === last).map((d) => <label key={d.id}><input type="checkbox" checked={via.includes(d.id)} onChange={() => save(way, DRIVES.map((x) => x.id).filter((x) => (x === d.id ? !via.includes(x) : via.includes(x))))} /><span><b>{d.name}</b><small>{d.over}</small></span></label>)}</div></fieldset>;
  return <>
    <div className="trip">{header}<div className="in">
      <h1>{way === 'tahoe' ? 'Driving to Tahoe' : 'Driving to the Bay'}</h1>
      <p className="lede" aria-live="polite">{legs.length ? says || 'No restrictions reported on these routes.' : 'Pick at least one route.'}</p>
      <div className="seg" role="group" aria-label="Direction"><button aria-pressed={way === 'tahoe'} onClick={() => save('tahoe', via)}>To Tahoe</button><button aria-pressed={way === 'bay'} onClick={() => save('bay', via)}>To the Bay</button></div>
      {pick('Ways over the mountains, pick any', false)}{pick('Last stretch', true)}
    </div></div>
    <section className="band"><div className="legs">{legs.map(({ d, sierra, bay, missing, level }) => {
      const sky = skies[d.at], hills = <div key="s"><h3>{d.last ? d.over : 'Mountains'}</h3>{!sierra ? <p>No current report. Check QuickMap.</p> : sierra.length ? notes(sierra) : <p>No restrictions reported.</p>}</div>;
      const flat = !!bay.length && <div key="b"><h3>Bay and valley: {bay.map((b) => b.name).join(', ')}</h3>{bay.some((b) => b.notices?.length) ? bay.map((b) => !!b.notices?.length && <div key={b.id}>{bay.length > 1 && <b>{b.name}</b>}{notes(b.notices)}</div>) : bay.every((b) => b.notices) && <p>No restrictions reported.</p>}</div>;
      return <article key={d.id} className={`leg ${level === 'clear' && missing.length ? '' : level}`}><h2>{d.name}</h2><p>{d.over}</p>
        <p className="say">{level === 'clear' && missing.length ? 'Report incomplete' : SAY[level]}</p>
        {!!missing.length && <p>No current report for {and(missing)}.</p>}
        {way === 'tahoe' ? [flat, hills] : [hills, flat]}
        {sky && <p className="sky">Next 24 hours at {d.near}: {sky.snow < 0.5 ? 'little or no snow' : `about ${Math.round(sky.snow)} in of snow`}, gusts to {Math.round(sky.gust)} mph.</p>}
      </article>; })}</div>
      <p className="note">{at ? `Caltrans report, ${clock(at)}. ` : ''}California roads only. For Mt. Rose Highway, the east shore and Reno, check <a href="https://www.nvroads.com/">nvroads.com</a>. No restrictions reported does not mean safe: check <a href="https://quickmap.dot.ca.gov/">QuickMap</a> right before you leave.</p></section>
  </>;
}
