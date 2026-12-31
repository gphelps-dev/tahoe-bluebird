// Downloads 30 years of daily weather per place, slowly, to stay inside Open-Meteo's free limits.
// Usage: node scripts/fetch-history.ts <folder>. Safe to rerun: finished places are skipped.
import { existsSync, writeFileSync } from 'node:fs';
import { PLACES } from '../lib/places.ts';
const dir = process.argv[2]; if (!dir) throw new Error('Give a folder to save into');
const wait = (s: number) => new Promise((r) => setTimeout(r, s * 1000));
for (const p of PLACES) {
  const f = `${dir}/${p.id}.json`; if (existsSync(f)) continue;
  const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${p.lat}&longitude=${p.lon}&elevation=${Math.round(p.ft * 0.3048)}&start_date=1996-10-01&end_date=2026-09-30&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum,cloud_cover_mean,wind_gusts_10m_max&temperature_unit=fahrenheit&precipitation_unit=inch&wind_speed_unit=mph&timezone=America%2FLos_Angeles`;
  let ok = false;
  for (let i = 0; i < 6 && !ok; i++) {
    const r = await fetch(url, { signal: AbortSignal.timeout(90_000) }).catch(() => null), d = r?.ok ? await r.json() : null;
    if (d?.daily?.time?.length > 10000) { writeFileSync(f, JSON.stringify(d.daily)); ok = true; console.log(p.id, d.daily.time.length, 'days'); }
    else { console.log(p.id, 'retry', r?.status); await wait(120); }
  }
  if (!ok) throw new Error(`No history for ${p.id}`);
  await wait(62);
}
console.log('done');
