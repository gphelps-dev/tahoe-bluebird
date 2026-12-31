'use client';
import { useState } from 'react';
import { YEARS, month, slot, startMonth, type Typical } from '@/lib/calendar';
import type { Day } from '@/lib/engine';
import { inches, longDay, pct } from '@/lib/format';
import Month, { Step } from './Month';

export default function Calendar({ days, usual, where }: { days: Day[]; usual: Typical[]; where: string }) {
  const today = days[0].date, end = days.at(-1)!.date;
  const open = startMonth(today);
  const [at, setAt] = useState(open), [blue, setBlue] = useState(false), [sel, setSel] = useState(open ? month(today, open).days.find(Boolean)! : today);
  const f = days.find((d) => d.date === sel), t = usual[slot(sel)];
  const odds = (date: string) => { const d = days.find((x) => x.date === date), u = usual[slot(date)]; return d ? (blue ? d.pBluebird : d.pSnow1) : u[blue ? 1 : 0] / 100; };
  const go = (to: number) => { setAt(to); setSel(to ? month(today, to).days.find(Boolean)! : today); };
  return (
    <section className="band cal" id="calendar">
      <h2>Plan ahead</h2>
      <div className="calbar">
        <div className="seg" role="group" aria-label="Show odds of"><button aria-pressed={!blue} onClick={() => setBlue(false)}>Snow</button><button aria-pressed={blue} onClick={() => setBlue(true)}>Bluebird</button></div>
        <Step today={today} at={at} go={go} />
      </div>
      <div className="calwrap">
        <div>
          <Month today={today} at={at} sel={sel} cell={(d) => ({ odds: odds(d), real: d <= end })} pick={setSel} label={blue ? 'bluebird' : 'snow'} />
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
