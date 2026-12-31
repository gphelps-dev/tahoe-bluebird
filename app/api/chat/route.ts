import { createAgentUIStreamResponse, type UIMessage } from 'ai';
import { checkBotId } from 'botid/server';
import { makeAssistant } from '@/lib/agent';
import { getBriefing, getSite } from '@/lib/data';
import { QUESTIONS_PER_DAY, claimQuestion } from '@/lib/limit';
import { HOME, placeById } from '@/lib/places';
export const maxDuration = 60;

const no = (status: number, error: string) => new Response(error, { status });

export async function POST(req: Request) {
  if ((await checkBotId()).isBot) return no(403, 'Automated requests are not allowed.');
  const body = await req.json().catch(() => null) as { messages?: UIMessage[]; place?: string } | null;
  // Only text from the last few turns is kept, so clients cannot forge tool results or send huge histories.
  const messages = (Array.isArray(body?.messages) ? body.messages : []).slice(-6)
    .filter((m) => m?.role === 'user' || m?.role === 'assistant')
    .map((m) => ({ id: String(m.id), role: m.role, parts: (Array.isArray(m.parts) ? m.parts : []).flatMap((p) => (p.type === 'text' && p.text ? [{ type: 'text' as const, text: String(p.text).slice(0, m.role === 'user' ? 400 : 1200) }] : [])) }))
    .filter((m) => m.parts.length);
  if (messages.at(-1)?.role !== 'user') return no(400, 'Ask a question first.');
  while (messages[0].role !== 'user') messages.shift();
  // Counted only once the question is valid. If the counter is down, refuse rather than spend without a limit.
  const slot = await claimQuestion(req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local');
  if (slot === 'spent') return no(429, `You have used your ${QUESTIONS_PER_DAY} questions for today. The forecast on this page stays live.`);
  if (slot === 'down') return no(503, 'The assistant is unavailable right now. The forecast on this page is still live.');
  const [site, briefing] = await Promise.all([getSite(), getBriefing()]);
  return createAgentUIStreamResponse({
    agent: makeAssistant(site, briefing, placeById(body?.place ?? '')?.id ?? HOME), uiMessages: messages, abortSignal: req.signal,
    onError: (e) => { console.error('chat', e); return 'The assistant is unavailable right now. The forecast on this page is still live.'; },
  });
}
