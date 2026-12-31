import { handleSchedule } from '@vercel/schedules';
import { revalidateTag } from 'next/cache';
import { needsBriefing, writeBriefing, type Briefing } from '@/lib/agent';
import { computeForecasts, getSite } from '@/lib/data';
import { clearOldQuestions } from '@/lib/limit';
import { evaluate } from '@/lib/skill';
import { fetchHistory, ymd } from '@/lib/sources';
import { readJson, writeJson } from '@/lib/store';
export const maxDuration = 300;

// Private: only Vercel's scheduler can reach this function (see vercel.json).
export const POST = handleSchedule(async () => {
  const day = ymd(new Date()), hour = Number(new Date().toLocaleString('en-US', { timeZone: 'America/Los_Angeles', hour: '2-digit', hourCycle: 'h23' }));
  const prevSkill = await readJson<{ computed: string }>('skill');
  if (!prevSkill || Date.now() - Date.parse(prevSkill.computed) > 20 * 3600e3) {
    try { await writeJson('skill', evaluate(await fetchHistory())); revalidateTag('skill', { expire: 0 }); } catch (e) { console.error('skill refresh', e); }
  }
  try { await writeJson('forecast', await computeForecasts()); revalidateTag('forecast', { expire: 0 }); } catch (e) { console.error('forecast refresh', e); }
  await clearOldQuestions().catch((e) => console.error('question cleanup', e));
  const prev = await readJson<Briefing>('briefing'), site = await getSite();
  const d = needsBriefing(prev, site, day, hour);
  console.log('briefing', d);
  if (!d.run) return;
  const b = await writeBriefing(site, { day, runsToday: d.runsToday });
  await writeJson('briefing', b);
  revalidateTag('briefing', { expire: 0 });
  console.log('briefing written', b.tokens);
});
