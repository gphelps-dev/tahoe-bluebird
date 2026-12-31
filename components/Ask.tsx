'use client';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { useState } from 'react';
import type { AssistantMessage } from '@/lib/agent';
const STARTERS = ['Which day should I ski this week?', 'What are the roads like right now?', 'Which resort gets the most snow next?'];
const DOING: Record<string, string> = { forecast: 'Reading the 14-day forecast', compare_places: 'Comparing the mountains', right_now: 'Checking live sensors', season_pattern: 'Checking the snowpack', model_accuracy: 'Checking model accuracy' };

export default function Ask({ place, perDay }: { place: string; perDay: number }) {
  const [text, setText] = useState('');
  const { messages, sendMessage, status, error, stop } = useChat<AssistantMessage>({ transport: new DefaultChatTransport({ api: '/api/chat', body: { place } }) });
  const busy = status === 'submitted' || status === 'streaming';
  const ask = (t: string) => { if (t.trim() && !busy) { sendMessage({ text: t.trim() }); setText(''); } };
  return (
    <div className="ask">
      <h3>Ask about your trip</h3>
      <div className="log" aria-live="polite">
        {messages.map((m, i) => {
          const live = busy && i === messages.length - 1;
          const said = m.parts.filter((p) => p.type === 'text').map((p) => p.text).join('').trim();
          const tool = m.parts.findLast((p) => p.type.startsWith('tool-'));
          return <p key={m.id} className={m.role}>{said || (!live && m.role === 'assistant' ? 'No answer came back. Please try asking again.' : tool ? `${DOING[tool.type.slice(5)] ?? 'Looking that up'}` : 'Thinking')}</p>;
        })}
        {status === 'submitted' && messages.at(-1)?.role === 'user' && <p className="assistant">Thinking</p>}
        {error && <p className="assistant" role="alert">{error.message.length < 140 && !error.message.startsWith('{') ? error.message : 'The assistant is unavailable right now. The forecast on this page is still live.'}</p>}
      </div>
      {!messages.length && <div className="starters">{STARTERS.map((s) => <button key={s} onClick={() => ask(s)}>{s}</button>)}</div>}
      <form onSubmit={(e) => { e.preventDefault(); ask(text); }}>
        <label className="sr" htmlFor="q">Your question</label>
        <input id="q" value={text} onChange={(e) => setText(e.target.value)} maxLength={400} placeholder="Driving up Friday with kids. Good idea?" autoComplete="off" />
        {busy ? <button type="button" onClick={stop}>Stop</button> : <button disabled={!text.trim()}>Ask</button>}
      </form>
      <p className="note">AI answers can be wrong. Not for road or avalanche safety. {perDay} questions a day.</p>
    </div>
  );
}
