// Asks the assistant a question using the stored forecast: node --env-file=.env.local scripts/try-question.ts "question"
import { makeAssistant } from '../lib/agent.ts';
import skillFile from '../lib/skill.json' with { type: 'json' };
import { fetchRoads } from '../lib/roads.ts';
import { fetchAlerts, fetchDiscussion, fetchGround, fetchNews, fetchOni, fetchSnowpack } from '../lib/sources.ts';
import { readJson } from '../lib/store.ts';
const [f, briefing, ground, alerts, discussion, snowpack, oni, news, roads] = await Promise.all([readJson('forecast'), readJson('briefing'), fetchGround(), fetchAlerts(), fetchDiscussion(), fetchSnowpack(), fetchOni(), fetchNews(), fetchRoads()]);
for (const q of process.argv.slice(2)) {
  const r = await makeAssistant({ ...(f as object), ground, alerts, discussion, snowpack, oni, news, roads, accuracy: skillFile } as never, briefing as never, 'northstar').generate({ prompt: q });
  console.log(`\nQ: ${q}\nA: ${r.text || '(no text)'}\nsteps ${r.steps.map((s) => `${s.finishReason} out=${s.usage.outputTokens} [${s.toolCalls.map((t) => t.toolName)}]`).join(' > ')}; in ${r.usage.inputTokens}, out ${r.usage.outputTokens}`);
}
