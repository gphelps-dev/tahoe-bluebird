'use client';
import { useEffect, useRef, useState } from 'react';
import { tooOld, type Cam } from '@/lib/cams';
import { bayName } from '@/lib/roads';
import { clock } from '@/lib/format';
/** A camera with no good current picture is hidden, and tried again every few minutes. Loads when it is about to be seen, then every minute while it stays in view. */
type Pic = { url: string; at: string } | null | undefined;
function Shot({ cam, open, has }: { cam: Cam; open: () => void; has: (p: Pic) => void }) {
  const box = useRef<HTMLLIElement>(null), [pic, setPic] = useState<Pic>();
  const tell = useRef(has); useEffect(() => { tell.current = has; }); useEffect(() => { tell.current(pic); }, [pic]);
  useEffect(() => {
    let seen = false, off = false, busy = false, gone = false, last = 0, url = '', at = '';
    const show = (u: string, t: string) => { const was = url; if (was) setTimeout(() => URL.revokeObjectURL(was), 3000); url = u; at = t; off = !u; setPic(u ? { url: u, at: t } : null); };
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
  return <li ref={box} hidden={pic === null}><button type="button" onClick={open} disabled={!pic} aria-label={`Enlarge ${bayName(cam.road)} at ${cam.name}`}><span className="shot">{pic ? <img src={pic.url} width={320} height={260} alt="" /> : <span>Loading</span>}</span>
    <b>{bayName(cam.road)}, {cam.name}</b><small>{pic ? clock(pic.at) : `${cam.ft.toLocaleString('en-US')} ft`}</small></button></li>;
}
/** Small tiles. Tapping one opens it large, with buttons to step through the rest. */
export default function Cams({ cams }: { cams: Cam[] }) {
  const [pics, setPics] = useState<Record<string, Pic>>({}), [id, setId] = useState(''), box = useRef<HTMLDialogElement>(null);
  const good = cams.filter((c) => pics[c.id]), i = good.findIndex((c) => c.id === id), cam = good[i], pic = cam && pics[cam.id];
  useEffect(() => { const b = box.current; if (!b) return; if (pic && !b.open) b.showModal(); if (!pic && b.open) b.close(); }, [pic]);
  const step = (n: number) => setId(good[(i + n + good.length) % good.length].id);
  return <><ul className="cams">{cams.map((c) => <Shot key={c.id} cam={c} open={() => setId(c.id)} has={(p) => setPics((o) => (o[c.id] === p ? o : { ...o, [c.id]: p }))} />)}</ul><p className="nocams">No current pictures right now.</p>
    <dialog ref={box} className="big" aria-label="Road camera" onClose={() => setId('')} onClick={(e) => { if (e.target === e.currentTarget) setId(''); }} onKeyDown={(e) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); }}>
      {pic && <div><img src={pic.url} width={320} height={260} alt={`${bayName(cam.road)} at ${cam.name}, ${clock(pic.at)}`} /><p><b>{bayName(cam.road)}, {cam.name}</b>{clock(pic.at)}, {cam.ft.toLocaleString('en-US')} ft</p>
        <p className="nav"><button type="button" onClick={() => step(-1)}>Previous</button><button type="button" onClick={() => step(1)}>Next</button><button type="button" onClick={() => setId('')} autoFocus>Close</button></p></div>}</dialog></>;
}
