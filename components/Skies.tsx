'use client';
import Snowfall from './Snowfall';
import { useEffect, useRef, useState } from 'react';
import { MODELS, type Day } from '@/lib/engine';
import { inches, longDay, pct, shortDate, sky, weekday } from '@/lib/format';

export default function Skies({ days, first, sky: bg, header, children }: { days: Day[]; first: number; sky: string; header: React.ReactNode; children: React.ReactNode }) {
  const [sel, setSel] = useState(first);
  const strip = useRef<HTMLDivElement>(null);
  // On phones the days are a swipeable strip, so start it at the day being shown.
  useEffect(() => { const s = strip.current, b = s?.children[first] as HTMLElement | undefined; if (s && b && first > 0) s.scrollLeft = b.offsetLeft - (s.clientWidth - b.offsetWidth) / 2; }, [first]);
  const d = days[sel], top = Math.max(1, ...d.byModel.map((m) => m.snow.hi), d.snow.hi);
  const mids = d.byModel.map((m) => m.snow.mid), spread = Math.max(...mids) - Math.min(...mids);
  // The scene follows the forecast for the chosen day.
  const wind = d.gust?.mid ?? 10, flakes = d.snow.mid < 0.5 ? 0 : Math.min(1, 0.2 + d.snow.mid / 12), wild = d.snow.mid >= 6 && wind >= 28;
  return (
    <>
      <div className="skyline" data-wild={wild || undefined} style={{ backgroundImage: bg, ['--cloud' as string]: 0.15 + 0.85 * (d.cloud / 100), ['--sway' as string]: `${Math.min(2.4, 0.5 + (d.gust?.mid ?? 10) / 28).toFixed(1)}deg` }}>
      {header}
      <div className="days" ref={strip} role="group" aria-label="Choose a day">
        {days.map((x, i) => (
          <button key={x.date} aria-pressed={i === sel} onClick={() => setSel(i)} style={{ ['--sky' as string]: sky(x) }}>
            <b>{i === 0 ? 'Today' : weekday(x.date)}</b><span>{shortDate(x.date)}</span>
            <strong>{Math.round(x.high.mid)}°</strong><span>{Math.round(x.low.mid)}°</span>
            <em>{x.snow.hi < 0.5 ? (x.pWet > 0.5 ? 'Rain' : 'Dry') : inches(x.snow)}</em>
            <small><span className="sr">Bluebird odds </span>{pct(x.pBluebird)}</small>
          </button>
        ))}
      </div>
      <div className="scene">{children}<Snowfall amount={flakes} wind={wind} wild={wild} /></div>
      </div>
      <section id="day" className="band day" aria-live="polite">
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
          <p className="note">8 in 10 of {d.runs} model runs. Ridge gusts run much higher.</p>
        </div>
        <div>
          <h3>{spread < 2 ? 'The models land close together' : `The models disagree by ${Math.round(spread)} inches`}</h3>
          <div className="models">
            {d.byModel.map((m) => { const info = MODELS.find((x) => x.id === m.model)!; return (
              <div key={m.model}>
                <span><b>{info.name}</b> {info.from}</span>
                <span className="track"><i style={{ left: `${(m.snow.lo / top) * 100}%`, right: `${100 - (m.snow.hi / top) * 100}%` }} /></span>
                <span className="val">{m.snow.mid.toFixed(m.snow.mid < 10 ? 1 : 0)} in</span><span className="trust">{pct(m.weight)} of the vote</span>
              </div>); })}
            <div className="blend"><span><b>Our blend</b></span><span className="track"><i style={{ left: `${(d.snow.lo / top) * 100}%`, right: `${100 - (d.snow.hi / top) * 100}%` }} /></span><span className="val">{d.snow.mid.toFixed(d.snow.mid < 10 ? 1 : 0)} in</span><span className="trust" /></div>
          </div>
          <p className="note">The better a model has been at Tahoe, the bigger its vote.</p>
        </div>
      </section>
    </>
  );
}
