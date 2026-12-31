'use client';
import { month } from '@/lib/calendar';
import { longDay, pct } from '@/lib/format';
export const LAST = 11; // months ahead
export type Cell = { odds: number; real: boolean } | null;
/** One month of days with odds. Used by the season calendar and the Driving page. */
export default function Month({ today, at, sel, cell, pick, label }: { today: string; at: number; sel: string; cell: (date: string) => Cell; pick: (date: string) => void; label: string }) {
  return <>
    <div className="week" aria-hidden="true">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <span key={d}>{d}</span>)}</div>
    <div className="month">{month(today, at).days.map((d, i) => {
      const c = d && d >= today ? cell(d) : null; if (!d || !c) return <span key={i} className="off">{d && +d.slice(8)}</span>;
      const share = Math.round(c.odds * 100);
      return <button type="button" key={d} aria-pressed={d === sel} className={`${c.real ? 'real' : 'usual'}${share >= 70 && c.real ? ' dark' : ''}`} style={{ ['--o' as string]: `${c.real ? 8 + share * 0.92 : share * 0.5}%` }} onClick={() => pick(d)}
        aria-label={`${longDay(d)}: ${pct(c.odds)} ${label} odds, ${c.real ? 'forecast' : 'typical'}`}><span>{+d.slice(8)}</span><b>{pct(c.odds)}</b></button>;
    })}</div>
    <p className="legend"><span><i className="real" />Forecast</span><span><i className="usual" />Typical for the date</span></p>
  </>;
}
export function Step({ today, at, go }: { today: string; at: number; go: (n: number) => void }) {
  return <div className="step"><button type="button" aria-label="Previous month" disabled={at === 0} onClick={() => go(at - 1)}>‹</button><h3 aria-live="polite">{month(today, at).title}</h3><button type="button" aria-label="Next month" disabled={at === LAST} onClick={() => go(at + 1)}>›</button></div>;
}
