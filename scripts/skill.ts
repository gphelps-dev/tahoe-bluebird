import { writeFileSync } from 'node:fs';
import { evaluate } from '../lib/skill.ts';
import { fetchHistory } from '../lib/sources.ts';
const t = Date.now(), r = evaluate(await fetchHistory());
writeFileSync('lib/skill.json', JSON.stringify(r));
console.log(Date.now() - t, 'ms', r.from, r.to); for (const s of r.scores) console.log(s.v, s.lead, s.n, 'blend', s.blend.toFixed(3), Object.entries(s.models).map(([k, v]) => k + ' ' + v!.toFixed(3)).join('  '));
