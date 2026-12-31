'use client';
import { useState } from 'react';
import { clock } from '@/lib/format';
import { H, LAKE, ROADS, W, type Event, type Feed, type Pt } from '@/lib/live';
const VIEWS = { all: [0, 0, W, H], lake: [W * 0.44, H * 0.17, W * 0.56, H * 0.56] } as const;
const TOWNS: [string, number, number, ('lake' | 'left')?][] = [['Colfax', 107, 325], ['Placerville', 187, 581, 'left'], ['Truckee', 520, 164, 'left'], ['Reno', 727, 22, 'left'], ['Tahoe City', 546, 274, 'left'], ['S. Lake\nTahoe', 645, 455], ['Kirkwood', 580, 602, 'left'], ['Northstar', 565, 200, 'lake'], ['Kings Beach', 608, 226, 'lake'], ['Meyers', 611, 497, 'lake']];
const d = (p: readonly Pt[]) => p.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');
const ICON: Record<Event['kind'], string> = { closed: 'M-6 0H6', crash: 'M0-6V1M0 5.5V5.6', hazard: 'M0-6V1M0 5.5V5.6', lane: 'M-3-6V6M3-6V6' };
const Pin = ({ kind }: { kind: Event['kind'] }) => <svg viewBox="-13 -13 26 26" className={`pin ${kind}`} aria-hidden="true">{kind === 'crash' ? <rect x="-8.5" y="-8.5" width="17" height="17" rx="2.5" transform="rotate(45)" /> : <circle r="11.5" />}<path d={ICON[kind]} /></svg>;
/** Drawn here rather than loaded from a map service, so it appears at once even on a weak signal. */
export default function RoadMap({ feed, down }: { feed: Feed | null; down: boolean }) {
  const [view, setView] = useState<keyof typeof VIEWS>('all'), [sel, setSel] = useState(''), [more, setMore] = useState(false);
  const [x, y, w, h] = VIEWS[view], list = feed?.events ?? [], pos = ([a, b]: Pt) => ({ left: `${((a - x) / w) * 100}%`, top: `${((b - y) / h) * 100}%` }), seen = ([a, b]: Pt) => a >= x && a <= x + w && b >= y && b <= y + h;
  const top = list.find((e) => e.id === sel), rows = more ? list : list.slice(0, 5), k = w / W;
  return <div className="map">
    <div className="seg" role="group" aria-label="Map area"><button type="button" aria-pressed={view === 'all'} onClick={() => setView('all')}>Whole drive</button><button type="button" aria-pressed={view === 'lake'} onClick={() => setView('lake')}>Around the lake</button></div>
    <div className="canvas">
      <svg viewBox={`${x} ${y} ${w} ${h}`} role="img" aria-label="Map of the roads to Lake Tahoe">
        <path d={d(LAKE) + 'Z'} fill="#8fc4ee" />
        {Object.entries(ROADS).map(([r, p]) => <path key={r} d={d(p)} className="way" strokeWidth={(/^(80|50)$/.test(r) ? 7 : 5) * k} />)}
        {list.map((e) => e.path && <path key={e.id} d={d(e.path)} className={`shut ${e.kind}`} strokeWidth={11 * k} />)}
      </svg>
      {TOWNS.map(([n, a, b, o]) => (o !== 'lake' || view === 'lake') && seen([a, b]) && <span key={n} className={`town ${o === 'left' ? 'left' : ''}`} style={pos([a, b])}>{n}</span>)}
      {feed?.chains.filter(seen).map((c, i) => <i key={i} className="chain" style={pos(c)} />)}
      {[...list].reverse().filter((e) => seen(e.p)).map((e) => <button type="button" key={e.id} className="spot" aria-pressed={sel === e.id} aria-label={`${e.title}, ${e.where}`} style={{ ...pos(e.p), zIndex: sel === e.id ? 3 : 2 }} onClick={() => setSel(sel === e.id ? '' : e.id)}><Pin kind={e.kind} /></button>)}
      {!feed && <p className="wait">{down ? 'Live reports could not be loaded.' : 'Loading live reports'}</p>}
    </div>
    <p className="legend"><span><Pin kind="closed" />Closed</span><span><Pin kind="crash" />Crash</span><span><Pin kind="hazard" />Hazard</span><span><i className="chain" />Chain control</span></p>
    {down && !feed && <p className="lost">Live reports could not be loaded. Check <a href="https://quickmap.dot.ca.gov/">QuickMap</a>.</p>}
    {!!feed?.missing.length && <p className="lost">Not loading right now: {feed.missing.join(', ')}. Check <a href="https://quickmap.dot.ca.gov/">QuickMap</a>.</p>}
    {top && !rows.includes(top) && <ul className="events">{row(top)}</ul>}
    {!!list.length && <ul className="events">{rows.map(row)}</ul>}
    {feed && !list.length && !feed.missing.length && <p>No crashes or closures reported on these roads.</p>}
    {list.length > 5 && <button type="button" className="all" onClick={() => setMore(!more)}>{more ? 'Show fewer' : `Show all ${list.length}`}</button>}
    <p className="src">CHP and Caltrans{feed && `, updated ${clock(new Date(feed.at).toISOString())}`}. California only. New crashes can take a few minutes to appear. Map from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>.</p>
  </div>;
  function row(e: Event) { return <li key={e.id} className={sel === e.id ? 'on' : ''}><button type="button" onClick={() => { setSel(sel === e.id ? '' : e.id); if (!seen(e.p)) setView('all'); }}><Pin kind={e.kind} /><span><b>{e.title}</b>{e.where}{e.at && <small>Since {clock(e.at)}</small>}</span></button></li>; }
}
