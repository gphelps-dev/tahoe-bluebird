'use client';
import { useEffect, useRef, useState } from 'react';
import { tooOld, type Cam } from '@/lib/cams';
import { bayName } from '@/lib/roads';
import { clock } from '@/lib/format';
/** A camera with no good current picture is hidden, and tried again every few minutes. Loads when it is about to be seen, then every minute while it stays in view. */
function Shot({ cam }: { cam: Cam }) {
  const box = useRef<HTMLLIElement>(null), [pic, setPic] = useState<{ url: string; at: string } | null | undefined>();
  useEffect(() => {
    let seen = false, off = false, busy = false, gone = false, last = 0, url = '', at = '';
    const show = (u: string, t: string) => { if (url) URL.revokeObjectURL(url); url = u; at = t; off = !u; setPic(u ? { url: u, at: t } : null); };
    const load = async () => {
      if (at && tooOld(Date.parse(at), Date.now())) show('', ''); // never leave an old road on screen
      if (!(seen || off) || busy || document.hidden || Date.now() - last < (off ? 170_000 : 55_000)) return;
      busy = true;
      try { const r = await fetch(`/api/cams/${cam.id}`, { signal: AbortSignal.timeout(15_000) }), t = r.headers.get('x-taken') ?? ''; const ok = r.status === 200 && !tooOld(Date.parse(t), Date.now()), b = ok ? await r.blob() : null; if (!gone) { last = Date.now(); if (b) show(URL.createObjectURL(b), t); else if (r.status === 204 || !at) show('', ''); } }
      catch { if (!gone && !at) { last = Date.now(); show('', ''); } }
      busy = false;
    };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; load(); }, { rootMargin: '300px' }), tick = setInterval(load, 15_000);
    io.observe(box.current!); document.addEventListener('visibilitychange', load);
    return () => { gone = true; io.disconnect(); clearInterval(tick); document.removeEventListener('visibilitychange', load); if (url) URL.revokeObjectURL(url); };
  }, [cam.id]);
  return <li ref={box} hidden={pic === null}><div className="shot">{pic ? <img src={pic.url} width={320} height={260} alt={`${bayName(cam.road)} at ${cam.name}, ${clock(pic.at)}`} /> : <span>Loading</span>}</div>
    <b>{bayName(cam.road)}, {cam.name}</b><span>{pic ? `${clock(pic.at)}, ` : ''}{cam.ft.toLocaleString('en-US')} ft</span></li>;
}
export default function Cams({ cams }: { cams: Cam[] }) { return <><ul className="cams">{cams.map((c) => <Shot key={c.id} cam={c} />)}</ul><p className="nocams">No current pictures right now.</p></>; }
