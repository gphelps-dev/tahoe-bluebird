// Turns the downloaded history into lib/typical.json. Usage: node scripts/build-typical.ts <folder>
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { slot, typical } from '../lib/calendar.ts';
import { PLACES } from '../lib/places.ts';
const out = Object.fromEntries(PLACES.filter((p) => existsSync(`${process.argv[2]}/${p.id}.json`)).map((p) => [p.id, typical(JSON.parse(readFileSync(`${process.argv[2]}/${p.id}.json`, 'utf8')))]));
writeFileSync('lib/typical.json', JSON.stringify(out));
for (const p of PLACES) if (!out[p.id]) console.log(p.id, 'has no history yet'); else console.log(p.id.padEnd(11), ['2000-01-15', '2000-03-01', '2000-04-15', '2000-07-15', '2000-11-15'].map((d) => `${d.slice(5)} ${out[p.id][slot(d)].join('/')}`).join('  '));
