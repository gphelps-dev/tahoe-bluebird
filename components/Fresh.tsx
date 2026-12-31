'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { clock } from '@/lib/format';
const OLD = 15 * 6e4;
/** A tab left open keeps running the old site after an update. Reload it once per new version, but never wipe out a chat or a half-typed question. */
async function upgrade() {
  try {
    const r = await fetch('/api/version', { cache: 'no-store' }), now = r.ok ? (await r.text()).trim() : '';
    if (!/^[\w-]{3,64}$/.test(now) || now === process.env.BUILD || sessionStorage.getItem('version') === now) return;
    if (document.querySelector('#ask p.user') || [...document.querySelectorAll('textarea')].some((t) => t.value)) return;
    sessionStorage.setItem('version', now); location.reload();
  } catch { /* offline: try again next time */ }
}
/** Reloads the data when the page was built a while ago: a first visit after a quiet spell, or an app left open. */
export default function Fresh({ at }: { at: number }) {
  const router = useRouter(), [old, setOld] = useState(false);
  useEffect(() => {
    let tries = 0, timer: ReturnType<typeof setTimeout> | undefined;
    // The first request makes the server rebuild the page, so a second one a few seconds later picks it up.
    const check = () => { clearTimeout(timer); setOld(Date.now() - at > 2 * OLD); if (document.visibilityState === 'visible' && Date.now() - at > OLD && tries < 3) { tries++; router.refresh(); timer = setTimeout(check, 8000); } };
    const back = () => { tries = 0; check(); if (document.visibilityState === 'visible') void upgrade(); };
    setOld(Date.now() - at > 2 * OLD); timer = setTimeout(() => { check(); void upgrade(); }, 1200); const each = setInterval(back, OLD / 3); document.addEventListener('visibilitychange', back);
    return () => { clearTimeout(timer); clearInterval(each); document.removeEventListener('visibilitychange', back); };
  }, [at, router]);
  return old ? <p className="alerts" role="status">This page is from {clock(new Date(at).toISOString())}. Conditions may have changed. <button type="button" onClick={() => location.reload()}>Update now</button></p> : null;
}
