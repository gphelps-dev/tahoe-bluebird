// Writes one same-day update on live data without storing it: node --env-file=.env.local scripts/try-update.ts
import { writeBriefing } from '../lib/agent.ts';
import { buildDays, scenarios, snowTotal } from '../lib/engine.ts';
import skillFile from '../lib/skill.json' with { type: 'json' };
import { fetchAlerts, fetchDiscussion, fetchEnsembles, fetchGround, fetchNews, fetchOni, fetchSnowpack } from '../lib/sources.ts';
import { fetchRoads } from '../lib/roads.ts';
const skill = skillFile.skill as never;
const [ens, ground, alerts, discussion, snowpack, oni, news, roads] = await Promise.all([fetchEnsembles(), fetchGround(), fetchAlerts(), fetchDiscussion(), fetchSnowpack(), fetchOni(), fetchNews(), fetchRoads()]);
const places = ens.map((e) => ({ days: buildDays(e.dates, e.members, skill), snow3: snowTotal(e.members, 0, 3, skill), snow7: snowTotal(e.members, 0, 7, skill), scenarios: scenarios(e.dates, e.members, skill) }));
console.log(await writeBriefing({ places, ground, alerts, discussion, snowpack, oni, news, roads } as never, { day: 'test', runsToday: 2 }));
