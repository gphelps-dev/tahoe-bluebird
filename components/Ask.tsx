'use client';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { useEffect, useRef, useState } from 'react';
import type { AssistantMessage } from '@/lib/agent';
const STARTERS = ['Which day should I ski this week?', 'What are the roads like right now?', 'Which resort gets the most snow next?'];
const DOING: Record<string, string> = { forecast: 'Reading the 14-day forecast', compare_places: 'Comparing the mountains', right_now: 'Checking live sensors', typical_conditions: 'Checking past years', season_pattern: 'Checking the snowpack', model_accuracy: 'Checking model accuracy' };

/** A turning snowflake and three dots while the answer is on its way. */
const Busy = ({ say }: { say: string }) => <span className="busy"><svg viewBox="-12 -12 24 24" aria-hidden="true">{[0, 60, 120, 180, 240, 300].map((a) => <path key={a} transform={`rotate(${a})`} d="M0 0V-10.5M0 -6L-3 -9M0 -6L3 -9" />)}</svg>{say}<span className="dots" aria-hidden="true"><i /><i /><i /></span></span>;

export default function Ask({ place, perDay }: { place: string; perDay: number }) {
  const [text, setText] = useState('');
  const { messages, sendMessage, status, error, stop } = useChat<AssistantMessage>({ transport: new DefaultChatTransport({ api: '/api/chat', body: { place } }) });
  const busy = status === 'submitted' || status === 'streaming';
  const log = useRef<HTMLDivElement>(null), follow = useRef(true), asked = messages.filter((m) => m.role === 'user').length;
  // Follow the answer as it arrives, but keep the question in view and stop if the reader scrolls away.
  useEffect(() => {
    const el = log.current, q = [...(el?.querySelectorAll<HTMLElement>('.user') ?? [])].at(-1);
    if (el && q && follow.current) el.scrollTop = Math.min(q.offsetTop, el.scrollHeight - el.clientHeight);
  }, [messages, status, error]);
  useEffect(() => { if (asked) log.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, [asked]);
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const b = box.current; if (b) { b.style.height = 'auto'; b.style.height = `${b.scrollHeight + b.offsetHeight - b.clientHeight}px`; } }, [text]); // grow with the text
  const moved = () => { follow.current = false; };
  const ask = (t: string) => { if (t.trim() && !busy) { follow.current = true; sendMessage({ text: t.trim() }); setText(''); } };
  return (
    <div className="ask" id="ask">
      <h3>Ask about your trip</h3>
      <div className="log" ref={log} onWheel={moved} onTouchMove={moved} aria-live="polite">
        {messages.map((m, i) => {
          const live = busy && i === messages.length - 1;
          const said = m.parts.filter((p) => p.type === 'text').map((p) => p.text).join('').trim();
          const tool = m.parts.findLast((p) => p.type.startsWith('tool-'));
          return <p key={m.id} className={m.role}>{said || (!live && m.role === 'assistant' ? 'No answer came back. Please try asking again.' : <Busy say={tool ? DOING[tool.type.slice(5)] ?? 'Looking that up' : 'Thinking'} />)}</p>;
        })}
        {status === 'submitted' && messages.at(-1)?.role === 'user' && <p className="assistant"><Busy say="Thinking" /></p>}
        {error && <p className="assistant" role="alert">{error.message.length < 140 && !error.message.startsWith('{') ? error.message : 'The assistant is unavailable right now. The forecast on this page is still live.'}</p>}
      </div>
      {!messages.length && <div className="starters">{STARTERS.map((s) => <button key={s} onClick={() => ask(s)}>{s}</button>)}</div>}
      <form onSubmit={(e) => { e.preventDefault(); ask(text); }}>
        <label className="sr" htmlFor="q">Your question</label>
        <textarea id="q" ref={box} rows={1} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); ask(text); } }} maxLength={400} placeholder="Is Friday good to drive?" autoComplete="off" enterKeyHint="send" />
        {busy ? <button type="button" onClick={stop}>Stop</button> : <button disabled={!text.trim()}>Ask</button>}
      </form>
      <p className="note">AI answers can be wrong. Never use them to decide if a road or slope is safe. {perDay} questions a day.</p>
    </div>
  );
}
