'use client';
import { useState } from 'react';
import { MODELS, type Day } from '@/lib/engine';
import { inches, longDay, pct, shortDate, sky, weekday } from '@/lib/format';

const flakes = (d: Day, k: number) => Array.from({ length: Math.min(34, Math.round(d.snow.mid * 3)) }, (_, i) => ({ x: (i * 61 + k * 23) % 97, y: (i * 37 + k * 11) % 96, s: 3 + ((i * 7) % 4) }));

export default function Skies({ days, first, sky: bg, header, children }: { days: Day[]; first: number; sky: string; header: React.ReactNode; children: React.ReactNode }) {
  const [sel, setSel] = useState(first);
  const d = days[sel], top = Math.max(1, ...d.byModel.map((m) => m.snow.hi), d.snow.hi);
  const mids = d.byModel.map((m) => m.snow.mid), spread = Math.max(...mids) - Math.min(...mids);
  return (
    <>
      <div className="skyline" style={{ backgroundImage: bg }}>
      {header}
      <div className="days" role="group" aria-label="Choose a day">
        {days.map((x, i) => (
          <button key={x.date} aria-pressed={i === sel} onClick={() => setSel(i)} style={{ ['--sky' as string]: sky(x) }}>
            <span className="fall" aria-hidden="true">{flakes(x, i).map((f, j) => <i key={j} style={{ left: f.x + '%', top: f.y + '%', width: f.s, height: f.s }} />)}</span>
            <b>{i === 0 ? 'Today' : weekday(x.date)}</b><span>{shortDate(x.date)}</span>
            <strong>{Math.round(x.high.mid)}°</strong><span>{Math.round(x.low.mid)}°</span>
            <em>{x.snow.hi < 0.5 ? (x.pWet > 0.5 ? 'Rain' : 'Dry') : inches(x.snow)}</em>
            <small><span className="sr">Bluebird odds </span>{pct(x.pBluebird)}</small>
          </button>
        ))}
      </div>
      {children}
      </div>
      <section className="band day" aria-live="polite">
        <div>
          <h2>{longDay(d.date)}</h2>
          <p className="big">{d.snow.hi < 0.5 ? (d.pWet > 0.5 ? 'Rain likely' : 'No snow expected') : `${inches(d.snow)} of snow`}</p>
          <dl>
            <div><dt>Bluebird odds</dt><dd>{pct(d.pBluebird)}</dd></div>
            <div><dt>6 in. or more</dt><dd>{pct(d.pSnow6)}</dd></div>
            <div><dt>High</dt><dd>{Math.round(d.high.lo)} to {Math.round(d.high.hi)}°</dd></div>
            <div><dt>Low</dt><dd>{Math.round(d.low.lo)} to {Math.round(d.low.hi)}°</dd></div>
            <div><dt>Cloud</dt><dd>{Math.round(d.cloud)}%</dd></div>
            <div><dt>Area gusts</dt><dd>{d.gust ? `${Math.round(d.gust.mid)} mph` : 'n/a'}</dd></div>
          </dl>
          <p className="note">Ranges cover 8 in 10 of the {d.runs} model runs. Ridge gusts run much higher than area gusts.</p>
        </div>
        <div>
          <h3>{spread < 2 ? 'The models land close together' : `The models disagree by ${Math.round(spread)} inches`}</h3>
          <div className="models">
            {d.byModel.map((m) => { const info = MODELS.find((x) => x.id === m.model)!; return (
              <div key={m.model}>
                <span><b>{info.name}</b> {info.from}</span>
                <span className="track"><i style={{ left: `${(m.snow.lo / top) * 100}%`, right: `${100 - (m.snow.hi / top) * 100}%` }} /><u style={{ left: `${(m.snow.mid / top) * 100}%` }} /></span>
                <span className="val">{m.snow.mid.toFixed(m.snow.mid < 10 ? 1 : 0)} in</span><span className="trust">{pct(m.weight)} of the vote</span>
              </div>); })}
            <div className="blend"><span><b>Our blend</b></span><span className="track"><i style={{ left: `${(d.snow.lo / top) * 100}%`, right: `${100 - (d.snow.hi / top) * 100}%` }} /><u style={{ left: `${(d.snow.mid / top) * 100}%` }} /></span><span className="val">{d.snow.mid.toFixed(d.snow.mid < 10 ? 1 : 0)} in</span><span className="trust" /></div>
          </div>
          <p className="note">Votes are earned: each model is weighted by how close it has been at Tahoe this far ahead. The mark is the middle run, the bar is the likely range.</p>
        </div>
      </section>
    </>
  );
}
