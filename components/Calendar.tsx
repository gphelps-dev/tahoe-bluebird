'use client';
import { useState } from 'react';
import { YEARS, month, slot, startMonth, type Typical } from '@/lib/calendar';
import type { Day } from '@/lib/engine';
import { inches, longDay, pct } from '@/lib/format';

const LAST = 11; // months ahead
export default function Calendar({ days, usual, where }: { days: Day[]; usual: Typical[]; where: string }) {
  const today = days[0].date, end = days.at(-1)!.date;
  const open = startMonth(today);
  const [at, setAt] = useState(open), [blue, setBlue] = useState(false), [sel, setSel] = useState(open ? month(today, open).days.find(Boolean)! : today);
  const m = month(today, at), f = days.find((d) => d.date === sel), t = usual[slot(sel)];
  const odds = (date: string) => { const d = days.find((x) => x.date === date), u = usual[slot(date)]; return d ? (blue ? d.pBluebird : d.pSnow1) : u[blue ? 1 : 0] / 100; };
  const go = (n: number) => { const to = Math.max(0, Math.min(LAST, at + n)); setAt(to); setSel(to ? month(today, to).days.find(Boolean)! : today); };
  return (
    <section className="band cal" id="calendar">
      <h2>Plan ahead</h2>
      <div className="calbar">
        <div className="seg" role="group" aria-label="Show odds of"><button aria-pressed={!blue} onClick={() => setBlue(false)}>Snow</button><button aria-pressed={blue} onClick={() => setBlue(true)}>Bluebird</button></div>
        <div className="step"><button aria-label="Previous month" disabled={at === 0} onClick={() => go(-1)}>‹</button><h3 aria-live="polite">{m.title}</h3><button aria-label="Next month" disabled={at === LAST} onClick={() => go(1)}>›</button></div>
      </div>
      <div className="calwrap">
        <div>
          <div className="week" aria-hidden="true">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <span key={d}>{d}</span>)}</div>
          <div className="month">{m.days.map((d, i) => {
            if (!d || d < today) return <span key={i} className="off">{d && +d.slice(8)}</span>;
            const o = odds(d), real = d <= end, share = Math.round(o * 100);
            return <button key={d} aria-pressed={d === sel} className={`${real ? 'real' : 'usual'}${share >= 70 && real ? ' dark' : ''}`} style={{ ['--o' as string]: `${real ? 8 + share * 0.92 : share * 0.5}%` }} onClick={() => setSel(d)}
              aria-label={`${longDay(d)}: ${pct(o)} ${blue ? 'bluebird' : 'snow'} odds, ${real ? 'forecast' : 'typical'}`}><span>{+d.slice(8)}</span><b>{pct(o)}</b></button>;
          })}</div>
          <p className="legend"><span><i className="real" />Forecast</span><span><i className="usual" />Typical for the date</span></p>
        </div>
        <div className="picked" aria-live="polite">
          <p className={f ? 'tag real' : 'tag'}>{f ? 'Forecast' : 'Typical, not a forecast'}</p>
          <h3>{longDay(sel)}</h3>
          <dl>
            <div><dt>1 in. or more</dt><dd>{f ? pct(f.pSnow1) : `${t[0]}%`}</dd></div>
            <div><dt>Bluebird odds</dt><dd>{f ? pct(f.pBluebird) : `${t[1]}%`}</dd></div>
            <div><dt>High</dt><dd>{f ? Math.round(f.high.mid) : t[3]}°</dd></div>
            <div><dt>Low</dt><dd>{f ? Math.round(f.low.mid) : t[4]}°</dd></div>
            {f && <div><dt>Snow</dt><dd>{f.snow.hi < 0.5 ? 'None' : inches(f.snow)}</dd></div>}
          </dl>
          <p className="note">{f ? `Usual for this date: ${t[0]}% snow, ${t[1]}% bluebird.` : `How often it happened ${where} around this date over the past ${YEARS} years. No one can forecast a single day this far out.`}</p>
        </div>
      </div>
      <p className="note">Percent is the chance of {blue ? 'a bluebird day' : 'an inch or more of snow'}.</p>
    </section>
  );
}
