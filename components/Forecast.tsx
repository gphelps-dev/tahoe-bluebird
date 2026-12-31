import Link from 'next/link';
import type { Briefing } from '@/lib/agent';
import type { Site } from '@/lib/data';
import { MODELS, fmtVis, localTo, nextBluebird, whiteout } from '@/lib/engine';
import { clock, inches, longDay, midDay, pct, sky, weekday } from '@/lib/format';
import { QUESTIONS_PER_DAY } from '@/lib/limit';
import { PLACES, pathFor } from '@/lib/places';
import season from '@/lib/season.json';
import Ask from './Ask';
import Ridge from './Ridge';
import Skies from './Skies';

const VAR = { tmax: ['Daytime high', '°F'], tmin: ['Overnight low', '°F'], precip: ['Rain and snow water', ' in'] } as const;
const until = (iso: string | null) => (iso ? ` until ${new Date(iso).toLocaleString('en-US', { timeZone: 'America/Los_Angeles', weekday: 'short', hour: 'numeric' })}` : '');

export default function Forecast({ site: all, briefing, id }: { site: Site; briefing: Briefing | null; id: string }) {
  const site = { ...all, ...localTo(id, all.ground, all.alerts) };
  const k = PLACES.findIndex((p) => p.id === id), place = PLACES[k], f = site.places[k], { days } = f;
  const where = `${place.kind === 'town' ? 'in' : 'at'} ${place.name}`;
  const next = nextBluebird(days), v = whiteout(site.ground, site.alerts, Date.now());
  const grad = days.map((d, i) => `${sky(d)} ${((i + 0.5) / days.length) * 100}%`).join(',');
  const fresh = site.ground.filter((g) => Date.now() - Date.parse(g.time) < 3 * 3600e3);
  const hourly = site.hourly?.[k], hMax = Math.max(1, ...(hourly ?? []).map((b) => b.snow + b.rain * 10));
  const acc = site.accuracy, wins = acc.scores.filter((s) => s.blend < Math.min(...Object.values(s.models))).length;
  const top7 = Math.max(1, ...site.places.map((p) => p.snow7.hi));
  const strong = season.filter((s) => s.oni != null && s.oni >= 1.5);
  return (
    <>
      {!!site.alerts?.length && <a className="alerts" href="https://forecast.weather.gov/MapClick.php?lat=39.17&lon=-120.14">{site.alerts.map((a) => <span key={a.headline}><b>{a.event}</b>{until(a.ends)}</span>)}</a>}
      {site.alerts === null && <a className="alerts" href="https://www.weather.gov/rev/"><span>Official warnings could not be loaded. Check weather.gov/rev.</span></a>}
      <Skies key={id} days={days} first={next.likely ? days.indexOf(next.day) : 0} sky={`linear-gradient(to bottom, rgb(5 20 50 / .32), transparent 62%), linear-gradient(90deg, ${grad})`} header={<header className="hero">
        <div className="bar">
          <Link className="logo" href="/">Tahoe Bluebird</Link>
          <nav aria-label="Page"><a href="#now">Right now</a><a href="#outlook">Outlook</a><a href="#mountains">Mountains</a><a href="#accuracy">Accuracy</a></nav>
        </div>
        <nav className="places" aria-label="Places">{PLACES.map((p) => <Link key={p.id} href={pathFor(p.id)} aria-current={p.id === id ? 'page' : undefined} scroll={false}>{p.name}</Link>)}</nav>
        <div className="lead">
          <div><h1>{next.likely ? `Next bluebird day ${where}: ${longDay(next.day.date)}` : `No clear bluebird day in sight ${where}`}</h1>
          <p>{next.likely ? `${pct(next.day.pBluebird)} odds of dry, clear and calm.` : `The best odds in the next two weeks are ${pct(next.day.pBluebird)}, on ${longDay(next.day.date)}.`} {f.snow3.hi >= 1 ? `First, ${inches(f.snow3)} of snow from today through ${longDay(days[2].date).split(',')[0]} at ${place.ft.toLocaleString()} ft.` : `Little or no snow through ${longDay(days[2].date).split(',')[0]} at ${place.ft.toLocaleString()} ft.`}</p></div>
          <a className="status" href="#now"><span>Is it a whiteout right now?</span><b>{v.title}</b><span>{v.why}</span></a>
        </div>
        <p className="key">Snowfall and bluebird odds, midnight to midnight, for 14 days</p>
      </header>}><Ridge /></Skies>

      <section className="now" id="now"><div className="band">
        <div><h2>{v.title}</h2><p className="lede">{v.why}</p>
          <p>Sources conflict because they measure different things. We believe instruments first, then the National Weather Service, then the model blend, and never let a valley sensor clear the ridges.</p></div>
        <div className="sensors">{fresh.length ? fresh.map((g) => <div key={g.station}><b>{g.name}</b><span>{g.ft.toLocaleString()} ft, {clock(g.time)}</span>
          <span className="read">{[g.visMi != null && `Sees ${fmtVis(g.visMi)}`, g.gustMph != null ? `gusts ${Math.round(g.gustMph)} mph` : g.windMph != null && `wind ${Math.round(g.windMph)} mph`, g.tempF != null && `${Math.round(g.tempF)}°`].filter(Boolean).join(', ') || 'No readings'}</span></div>) : <p>No ground sensor has reported in the last three hours.</p>}</div>
        {hourly && <div className="hours"><h3>Next 48 hours {where}</h3><div className="scroll" tabIndex={0} role="region" aria-label="Next 48 hours"><ol>{hourly.map((b, i) => { const [d, t] = b.time.split('T'), h = Number(t.slice(0, 2)); return <li key={b.time}>
          <span className="when"><b>{i === 0 || h < 3 ? weekday(d) : ''}</b>{h % 12 || 12} {h < 12 ? 'am' : 'pm'}</span>
          <span className="col"><i style={{ height: `${((b.snow + b.rain * 10) / hMax) * 100}%` }} className={b.rain * 10 > b.snow ? 'rain' : ''} /></span>
          <b>{b.rain * 10 > b.snow ? `${b.rain.toFixed(1)} rain` : b.snow < 0.1 ? '0 in' : `${b.snow.toFixed(1)} in`}</b><span>{Math.round(b.temp)}°</span><span>{Math.round(b.gust)} mph</span><span>{(Math.round(b.freezing / 100) / 10).toFixed(1)}k ft</span></li>; })}</ol></div><p className="note">Per three hours: snow or rain, temperature, gusts, and the freezing level. Snow usually falls to about 1,000 ft below that level.</p></div>}
      </div></section>

      <section className="deep" id="outlook"><div className="band two">
        <div className="brief">
          {briefing ? <>
            <h2>{briefing.headline}</h2><p className="lede">{briefing.outlook}</p>
            <ul>{briefing.calls.map((c) => <li key={c.when + c.call}><b>{c.when}</b><span>{c.call}</span></li>)}</ul>
            <h3>Where the sources conflict</h3><p>{briefing.conflict}</p><h3>What would change this</h3><p>{briefing.watch}</p>
            <p className="note">Written {clock(briefing.at)} by our AI forecaster (Claude Sonnet 5.6) for the whole basin. Confidence: {briefing.confidence}.</p>
          </> : <>
            <h2>What the official forecasters say</h2>
            {site.discussion?.key.length ? <ul className="plain">{site.discussion.key.slice(0, 3).map((x) => <li key={x}><span>{x}</span></li>)}</ul> : <p>The National Weather Service discussion could not be loaded.</p>}
            <p className="note">{site.discussion && `National Weather Service Reno, ${clock(site.discussion.issued)}. `}Our AI forecaster’s next briefing has not been written yet.</p>
          </>}
        </div>
        <Ask key={id} place={id} perDay={QUESTIONS_PER_DAY} />
      </div></section>

      {!!f.scenarios.length && <section className="band"><h2>{f.scenarios.length === 3 ? 'Three ways' : 'Two ways'} the next two weeks could go</h2>
        <p className="lede">We sort every long-range model run by its storm pattern from {midDay(days[3].date)} on. The share shows how many land in each camp.</p>
        <div className="ways">{f.scenarios.map((s) => { const m = Math.max(1, ...f.scenarios.flatMap((x) => x.daily)); return <article key={s.name}>
          <h3>{s.name}</h3><p className="big">{pct(s.share)}</p>
          <div className="bars" aria-hidden="true">{s.daily.map((x, i) => <i key={i} style={{ height: `${Math.max(2, (x / m) * 100)}%` }} />)}</div>
          <p className="ends"><span>{midDay(days[3].date)}</span><span>{midDay(days.at(-1)!.date)}</span></p>
          <p>{s.snow < 1 ? 'Almost no new snow.' : `About ${Math.round(s.snow)} inches ${where}${s.peak ? `, heaviest near ${midDay(s.peak)}` : ''}.`}</p></article>; })}</div></section>}

      <section className="ice" id="mountains"><div className="band"><h2>Where the snow lands this week</h2>
        <div className="rows">{site.places.map((p, i) => ({ p, q: PLACES[i], b: nextBluebird(p.days).day })).sort((a, b) => b.p.snow7.mid - a.p.snow7.mid).map(({ p, q, b }) => <Link key={p.id} href={pathFor(p.id)} aria-current={p.id === id ? 'page' : undefined}>
          <span><b>{q.name}</b>{q.ft.toLocaleString()} ft</span><span className="track"><i style={{ left: `${(p.snow7.lo / top7) * 100}%`, right: `${100 - (p.snow7.hi / top7) * 100}%` }} /><u style={{ left: `${(p.snow7.mid / top7) * 100}%` }} /></span>
          <span className="val">{inches(p.snow7)}</span><span className="blue">Bluebird {midDay(b.date)} <b>{pct(b.pBluebird)}</b></span></Link>)}</div>
        <p className="note">Snow from today through the next six days, with the middle run marked, then the next bluebird day, or the best odds of one. Towns show what falls as snow at town level.</p></div></section>

      <section className="band two"><div><h2>The snowpack today</h2>
        {site.snowpack ? <div className="pack">{site.snowpack.map((s) => <div key={s.name}><span><b>{s.name}</b>{s.ft.toLocaleString()} ft</span><span className="track"><i style={{ width: `${Math.min(100, (s.pct ?? 0) / 2)}%` }} /><u style={{ left: '50%' }} /></span><span className="val">{s.pct == null ? 'n/a' : `${s.pct}%`}</span><span>{s.depth == null ? '' : `${s.depth} in deep`}</span></div>)}</div> : <p>Snow sensors could not be reached.</p>}
        <p className="note">Water in the snow against the median for the date (the mark). USDA SNOTEL sensors, last daily reading.</p></div>
        <div><h2>{site.oni && site.oni.value >= 0.5 ? `El Niño is ${site.oni.value >= 2 ? 'very strong' : site.oni.value >= 1.5 ? 'strong' : 'active'}. That is not a promise of snow` : 'What El Niño has meant for Tahoe'}</h2>
        <div className="scatter" role="img" aria-label={`Peak Tahoe snowpack against El Niño strength for ${season.length} winters. Strong El Niño winters ranged from ${Math.min(...strong.map((s) => s.pct))} to ${Math.max(...strong.map((s) => s.pct))} percent of median.`}>
          <hr style={{ bottom: `${(100 / 240) * 100}%` }} /><span className="ax" style={{ bottom: `${(100 / 240) * 100}%` }}>Normal</span>
          {season.filter((s) => s.oni != null).map((s) => { const x = ((s.oni! + 2) / 5) * 100; return <i key={s.year} className={s.oni! >= 1.5 ? 'on' : ''} style={{ left: `${x}%`, bottom: `${(s.pct / 240) * 100}%` }}>{s.oni! >= 1.5 && <b>{s.year}</b>}</i>; })}
          {site.oni && <span className="here" style={{ left: `${Math.min(98, ((site.oni.value + 2) / 5) * 100)}%` }}>Now</span>}</div>
        <p className="ends"><span>La Niña winters</span><span>Strong El Niño winters</span></p>
        <p className="note">Each dot is one winter since 1981: peak snowpack at up to 8 Tahoe sensors. The {strong.length} strong El Niño winters ran from {Math.min(...strong.map((s) => s.pct))}% to {Math.max(...strong.map((s) => s.pct))}% of median. NOAA index{site.oni ? `, latest ${site.oni.value.toFixed(1)}` : ''}.</p></div></section>

      <section className="deep" id="accuracy"><div className="band"><h2>We check our work: the blend beat every model in {wins} of {acc.scores.length} tests</h2>
        <p className="lede">Average miss against {6} Tahoe mountain sensors, {midDay(acc.from)} to {midDay(acc.to)}. Each forecast was scored using only what was known when it was made.</p>
        <div className="scroll" tabIndex={0} role="region" aria-label="Accuracy table"><table><thead><tr><th>Forecast</th><th>Ahead</th><th>Our blend</th>{MODELS.map((m) => <th key={m.id}>{m.name}</th>)}</tr></thead><tbody>
          {[...acc.scores].sort((a, b) => Object.keys(VAR).indexOf(a.v) - Object.keys(VAR).indexOf(b.v) || a.lead - b.lead).map((s) => { const best = Math.min(s.blend, ...Object.values(s.models)), dp = s.v === 'precip' ? 2 : 1, u = VAR[s.v][1]; return <tr key={s.v + s.lead}><th scope="row">{VAR[s.v][0]}</th><td>{s.lead} {s.lead === 1 ? 'day' : 'days'}</td>
            {[s.blend, ...MODELS.map((m) => s.models[m.id])].map((x, i) => <td key={i} className={x === best ? 'best' : ''}>{x == null ? 'n/a' : x.toFixed(dp) + u}</td>)}</tr>; })}</tbody></table></div>
        <p className="note">Lowest miss in each row is highlighted, including where a single model beats us. This tests the weighting on each model’s main run. Bluebird odds and snow depth have not been scored yet.</p></div></section>

      <footer><div className="band"><p className="logo">Tahoe Bluebird</p>
        <p>Free, with no ads and no sign-up. A bluebird day here means almost no precipitation, under 30% cloud on average and area gusts under 30 mph.</p>
        <p>Before you drive, check <a href="https://quickmap.dot.ca.gov/">Caltrans QuickMap</a> and <a href="https://www.nvroads.com/">Nevada roads</a>. Before you leave a resort boundary, read the <a href="https://www.sierraavalanchecenter.org/">Sierra Avalanche Center</a> forecast. This site is not an official warning source.</p>
        <p className="note">Model data by <a href="https://open-meteo.com/">Open-Meteo</a> (CC BY 4.0) from ECMWF, NOAA, DWD and the Canadian Meteorological Centre. Warnings and stations from the National Weather Service. Snowpack from USDA NRCS. Forecast updated {clock(site.at)}. Not affiliated with any resort.</p></div></footer>
    </>
  );
}
