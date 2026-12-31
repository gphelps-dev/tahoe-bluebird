import Link from 'next/link';
import type { Briefing } from '@/lib/agent';
import type { Site } from '@/lib/data';
import { answers, schema } from '@/lib/answers';
import { checkReports } from '@/lib/check';
import { MODELS, fmtVis, localTo, nextBluebird, whiteout } from '@/lib/engine';
import { clock, inches, longDay, midDay, pct, sky, weekday } from '@/lib/format';
import { QUESTIONS_PER_DAY } from '@/lib/limit';
import { ROUTES, current, roadSummary } from '@/lib/roads';
import { PLACES, pathFor } from '@/lib/places';
import season from '@/lib/season.json';
import Ask from './Ask';
import Places from './Places';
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
  const checks = checkReports({ ground: site.ground, alerts: site.alerts, block: site.hourly?.[k]?.[0], place: where, news: site.news, now: Date.now() }), clash = checks.filter((c) => c.result === 'conflict').length;
  const roads = current(site.roads, Date.now()), route = ROUTES[id] ?? [], mine = roads.filter((r) => route.includes(r.id)), others = roads.filter((r) => !route.includes(r.id)), asOf = roads.find((r) => r.road)?.road?.at;
  const shut = others.filter((r) => r.road?.level === 'closed').length, nevada = ['mt-rose', 'heavenly', 'south-lake', 'reno'].includes(id);
  const roadRow = (r: (typeof roads)[number]) => <li key={r.id}>
    <span className="road"><b>{r.name}</b>{r.over}</span>
    <div>{!r.road ? <p>No current report. Check QuickMap.</p> : !r.road.notices.length ? <p>No restrictions reported.</p>
      : r.road.notices.map((n) => <p key={n.what + n.where}><b className={n.level}>{n.what}</b><span>{n.where}{n.why && `, ${n.why}`}</span></p>)}</div></li>;
  const nevadaRow = <li key="nv"><span className="road"><b>Nevada roads</b>Mt. Rose Highway, east shore, Reno</span><div><p>We have no live feed for these yet. <a href="https://www.nvroads.com/">Check nvroads.com</a></p></div></li>;
  const qa = answers(all, id, Date.now());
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
          <nav aria-label="Page"><a href="#now">Right now</a><a href="#roads">Roads</a><a href="#outlook">Outlook</a><a href="#mountains">Mountains</a><a href="#accuracy">Accuracy</a></nav>
          <a className="stuck" href="#stuck">Stuck?</a>
        </div>
        <Places id={id} />
        <div className="lead">
          <div><h1>{f.snow3.hi >= 1 ? <><strong style={{ ['--em' as string]: `${Math.round(f.snow3.lo)}${Math.round(f.snow3.hi)}`.length * 0.6 + 1.3 }}>{Math.round(f.snow3.lo)}<s>–</s>{Math.round(f.snow3.hi)}<abbr title="inches">″</abbr></strong> of snow {where}, today through {longDay(days[2].date).split(',')[0]}</>
            : <><strong style={{ ['--em' as string]: 2.6 }}>{pct(next.day.pBluebird)}</strong> bluebird odds {where} on {longDay(next.day.date)}</>}</h1></div>
          <div className="quick">
            <a href="#roads" className="wide"><span>Driving</span><b>{roadSummary(id, site.roads, Date.now())}</b></a>
            <a href="#now"><span>Whiteout?{clash > 0 && ' Reports conflict.'}</span><b>{v.title}</b></a>
            <a href="#day"><span>{next.likely ? 'Next bluebird day' : 'Best bluebird odds'}</span><b>{midDay(next.day.date)}, {pct(next.day.pBluebird)}</b></a>
          </div>
        </div>
        <p className="key">Snow and bluebird odds, next 14 days</p>
      </header>}><Ridge /></Skies>

      <section className="now" id="now"><div className="band">
        <div><h2>{v.title}</h2><p className="lede">{v.why}</p>
          <p className="note">When sources conflict we trust sensors first, then official forecasters, then models.</p></div>
        <div className="sensors">{fresh.length ? fresh.map((g) => <div key={g.station}><b>{g.name}</b><span>{g.ft.toLocaleString()} ft, {clock(g.time)}</span>
          <span className="read">{[g.visMi != null && `Sees ${fmtVis(g.visMi)}`, g.gustMph != null ? `gusts ${Math.round(g.gustMph)} mph` : g.windMph != null && `wind ${Math.round(g.windMph)} mph`, g.tempF != null && `${Math.round(g.tempF)}°`].filter(Boolean).join(', ') || 'No readings'}</span></div>) : <p>No ground sensor has reported in the last three hours.</p>}</div>
        {!!checks.length && <div className="checks"><h3>{clash ? `${clash} ${clash === 1 ? 'report conflicts' : 'reports conflict'} with live sensors` : 'No conflicts with live sensors'}</h3>
          <ul>{checks.map((c) => <li key={c.who + c.says} className={c.result}><b>{c.who}</b><span>{c.url ? <a href={c.url}>{c.says}</a> : c.says}</span><span>{c.sensors}</span><em>{c.warning && c.result === 'conflict' ? 'Not in valleys' : { match: 'Matches', conflict: 'Conflicts', unknown: 'Can’t confirm', none: 'No claim' }[c.result]}</em></li>)}</ul>
          <p className="note">Not an all-clear. Official warnings still stand, and no sensor here can see the ridges.</p></div>}
        {hourly && <div className="hours"><h3>Next 48 hours {where}</h3><div className="scroll" tabIndex={0} role="region" aria-label="Next 48 hours"><ol>{hourly.map((b, i) => { const [d, t] = b.time.split('T'), h = Number(t.slice(0, 2)); return <li key={b.time}>
          <span className="when"><b>{i === 0 || h < 3 ? weekday(d) : ''}</b>{h % 12 || 12} {h < 12 ? 'am' : 'pm'}</span>
          <span className="col"><i style={{ height: `${((b.snow + b.rain * 10) / hMax) * 100}%` }} className={b.rain * 10 > b.snow ? 'rain' : ''} /></span>
          <b>{b.rain * 10 > b.snow ? `${b.rain.toFixed(1)} rain` : b.snow < 0.1 ? '0 in' : `${b.snow.toFixed(1)} in`}</b><span>{Math.round(b.temp)}°</span><span>{Math.round(b.gust)} mph</span><span>{(Math.round(b.freezing / 100) / 10).toFixed(1)}k ft</span></li>; })}</ol></div><p className="note">Every three hours: snow or rain, temperature, gusts, freezing level.</p></div>}
      </div></section>

      <section className="band" id="roads"><h2>Driving to {place.name}</h2>
        <p className="lede">{roadSummary(id, site.roads, Date.now())}.</p>
        <ul className="roads">{mine.map(roadRow)}{(nevada || !mine.length) && nevadaRow}</ul>
        <details><summary>Other Tahoe roads{shut > 0 && `, ${shut} with closures`}</summary><ul className="roads">{others.map(roadRow)}{!nevada && nevadaRow}</ul></details>
        <p className="note">{asOf ? `Caltrans report, ${clock(asOf)}. ` : ''}Roads change fast in a storm. Check <a href="https://quickmap.dot.ca.gov/">QuickMap</a> right before you leave.</p>
        <aside className="help" id="stuck"><h3>Stuck in the snow?</h3>
          <p>In danger, hurt or getting cold? Call 911 first.</p>
          <p>Safe but stuck? NorCal 4x4 Rescue is a volunteer group that pulls people out for free. Post your location, vehicle and what happened.</p>
          <p className="acts"><a className="btn hot" href="tel:911">Call 911</a><a className="btn" href="https://www.facebook.com/groups/412330832456303/" target="_blank" rel="noopener noreferrer">Ask NorCal 4x4 Rescue</a></p>
          <p className="note">Stay with your car. Keep the exhaust pipe clear of snow before running the engine. The group is on Facebook and is not run by us, so help is not guaranteed.</p></aside></section>

      <section className="deep" id="outlook"><div className={briefing ? 'band two' : 'band'}>
        <div className="brief">
          {briefing ? <>
            <h2>{briefing.headline}</h2><p className="lede">{briefing.outlook}</p>
            <ul>{briefing.calls.map((c) => <li key={c.when + c.call}><b>{c.when}</b><span>{c.call}</span></li>)}</ul>
            <details><summary>Why we think so</summary><p>{briefing.conflict}</p><p>{briefing.watch}</p></details>
            <p className="note">AI forecaster, {clock(briefing.at)}. Confidence: {briefing.confidence}.</p>
          </> : <>
            <h2>What the official forecasters say</h2>
            {site.discussion?.key.length ? <ul className="plain">{site.discussion.key.slice(0, 3).map((x) => <li key={x}><span>{x.split(/(?<=\.)\s/)[0]}</span></li>)}</ul> : <p>The National Weather Service discussion could not be loaded.</p>}
            <p className="note">{site.discussion && `National Weather Service Reno, ${clock(site.discussion.issued)}. `}</p>
          </>}
        </div>
        {/* No briefing yet means the AI account is not working, so do not offer questions. */}
        {briefing && <Ask key={id} place={id} perDay={QUESTIONS_PER_DAY} />}
      </div></section>

      {!!f.scenarios.length && <section className="band"><h2>{f.scenarios.length === 3 ? 'Three ways' : 'Two ways'} the next two weeks could go</h2>
        <p className="lede">Every long-range model run, sorted by storm pattern.</p>
        <div className="ways">{f.scenarios.map((s) => { const m = Math.max(1, ...f.scenarios.flatMap((x) => x.daily)); return <article key={s.name}>
          <h3>{s.name}</h3><p className="big">{pct(s.share)}</p>
          <div className="bars" aria-hidden="true">{s.daily.map((x, i) => <i key={i} style={{ height: `${Math.max(2, (x / m) * 100)}%` }} />)}</div>
          <p className="ends"><span>{midDay(days[3].date)}</span><span>{midDay(days.at(-1)!.date)}</span></p>
          <p>{s.snow < 1 ? 'Almost no new snow.' : `About ${Math.round(s.snow)} inches ${where}${s.peak ? `, heaviest near ${midDay(s.peak)}` : ''}.`}</p></article>; })}</div></section>}

      <section className="ice" id="mountains"><div className="band"><h2>Where the snow lands this week</h2>
        <div className="rows">{site.places.map((p, i) => ({ p, q: PLACES[i], b: nextBluebird(p.days).day })).sort((a, b) => b.p.snow7.mid - a.p.snow7.mid).map(({ p, q, b }) => <Link key={p.id} href={pathFor(p.id)} aria-current={p.id === id ? 'page' : undefined}>
          <span><b>{q.name}</b>{q.ft.toLocaleString()} ft</span><span className="track"><i style={{ left: `${(p.snow7.lo / top7) * 100}%`, right: `${100 - (p.snow7.hi / top7) * 100}%` }} /><u style={{ left: `${(p.snow7.mid / top7) * 100}%` }} /></span>
          <span className="val">{inches(p.snow7)}</span><span className="blue">Bluebird {midDay(b.date)} <b>{pct(b.pBluebird)}</b></span></Link>)}</div>
        <p className="note">Seven-day range, middle run marked, then the best bluebird day.</p></div></section>

      <section className="band two"><div><h2>The snowpack today</h2>
        {site.snowpack ? <div className="pack">{site.snowpack.map((s) => <div key={s.name}><span><b>{s.name}</b>{s.ft.toLocaleString()} ft</span><span className="track"><i style={{ width: `${Math.min(100, (s.pct ?? 0) / 2)}%` }} /><u style={{ left: '50%' }} /></span><span className="val">{s.pct == null ? 'n/a' : `${s.pct}%`}</span><span>{s.depth == null ? '' : `${s.depth} in deep`}</span></div>)}</div> : <p>Snow sensors could not be reached.</p>}
        <p className="note">Percent of normal for today’s date. The mark is normal.</p></div>
        <div><h2>{site.oni && site.oni.value >= 1.5 ? 'Strong El Niño: big winter or bust' : 'Strong El Niño winters go both ways'}</h2>
        <p className="lede">{site.oni && site.oni.value >= 1.5 ? `This is a ${site.oni.value >= 2 ? 'very strong' : 'strong'} El Niño winter. ` : ''}Here is how deep the snow got in past ones.</p>
        <div className="pack past">{strong.map((s) => <div key={s.year}><span><b>{s.year - 1}–{String(s.year).slice(2)}</b></span><span className="track"><i style={{ width: `${Math.min(100, (s.pct / 220) * 100)}%` }} /><u style={{ left: `${(100 / 220) * 100}%` }} /></span><span className="val">{s.pct}%</span><span>{s.pct >= 150 ? 'Huge' : s.pct >= 110 ? 'Above normal' : s.pct >= 90 ? 'Normal' : s.pct >= 70 ? 'Below normal' : 'Very low'}</span></div>)}</div>
        <p className="note">Peak snowpack, percent of normal. The mark is normal. Only {strong.length} winters since 1981, so treat it as a hint.</p></div></section>

      <section className="deep" id="accuracy"><div className="band"><h2>Our blend beat every single model in {wins} of {acc.scores.length} tests</h2>
        <p className="lede">Scored against six Tahoe mountain sensors.</p>
        <details><summary>See every test, including the ones we lost</summary><div className="scroll" tabIndex={0} role="region" aria-label="Accuracy table"><table><thead><tr><th>Forecast</th><th>Ahead</th><th>Our blend</th>{MODELS.map((m) => <th key={m.id}>{m.name}</th>)}</tr></thead><tbody>
          {[...acc.scores].sort((a, b) => Object.keys(VAR).indexOf(a.v) - Object.keys(VAR).indexOf(b.v) || a.lead - b.lead).map((s) => { const best = Math.min(s.blend, ...Object.values(s.models)), dp = s.v === 'precip' ? 2 : 1, u = VAR[s.v][1]; return <tr key={s.v + s.lead}><th scope="row">{VAR[s.v][0]}</th><td>{s.lead} {s.lead === 1 ? 'day' : 'days'}</td>
            {[s.blend, ...MODELS.map((m) => s.models[m.id])].map((x, i) => <td key={i} className={x === best ? 'best' : ''}>{x == null ? 'n/a' : x.toFixed(dp) + u}</td>)}</tr>; })}</tbody></table></div>
        <p className="note">Average miss, {midDay(acc.from)} to {midDay(acc.to)}, using only what was known when each forecast was made. Best in each row is highlighted. This tests each model’s main run; bluebird odds and snow depth are not scored yet.</p></details></div></section>

      <section className="band qa" id="answers"><h2>Quick answers</h2>
        {qa.map((x) => <details key={x.q}><summary><h3>{x.q}</h3></summary><p>{x.a}</p></details>)}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema(all, id, qa)).replace(/</g, '\\u003c') }} /></section>

      <footer><div className="band"><p className="logo">Tahoe Bluebird</p>
        <p>Free. No ads. No sign-up.</p><p className="note">Bluebird means dry, under 30% cloud and gusts under 30 mph.</p>
        <p>Check <a href="https://quickmap.dot.ca.gov/">Caltrans QuickMap</a> or <a href="https://www.nvroads.com/">Nevada roads</a> before driving, and the <a href="https://www.sierraavalanchecenter.org/">Sierra Avalanche Center</a> before going out of bounds. This is not an official warning source.</p>
        <p className="note">Model data by <a href="https://open-meteo.com/">Open-Meteo</a> (CC BY 4.0) from ECMWF, NOAA, DWD and the Canadian Meteorological Centre. Warnings and stations from the National Weather Service. Snowpack from USDA NRCS. Forecast updated {clock(site.at)}. Not affiliated with any resort.</p></div></footer>
    </>
  );
}
