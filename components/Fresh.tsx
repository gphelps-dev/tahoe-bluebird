'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { clock } from '@/lib/format';
const OLD = 15 * 6e4;
/** Reloads the data when the page was built a while ago: a first visit after a quiet spell, or an app left open. */
export default function Fresh({ at }: { at: number }) {
  const router = useRouter(), [old, setOld] = useState(false);
  useEffect(() => {
    let tries = 0, timer: ReturnType<typeof setTimeout> | undefined;
    // The first request makes the server rebuild the page, so a second one a few seconds later picks it up.
    const check = () => { clearTimeout(timer); setOld(Date.now() - at > 2 * OLD); if (document.visibilityState === 'visible' && Date.now() - at > OLD && tries < 3) { tries++; router.refresh(); timer = setTimeout(check, 8000); } };
    const back = () => { tries = 0; check(); };
    setOld(Date.now() - at > 2 * OLD); timer = setTimeout(check, 1200); const each = setInterval(back, OLD / 3); document.addEventListener('visibilitychange', back);
    return () => { clearTimeout(timer); clearInterval(each); document.removeEventListener('visibilitychange', back); };
  }, [at, router]);
  return old ? <p className="alerts" role="status">This page is from {clock(new Date(at).toISOString())}. Conditions may have changed. <button type="button" onClick={() => location.reload()}>Update now</button></p> : null;
}
