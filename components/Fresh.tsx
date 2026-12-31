'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
const OLD = 15 * 6e4;
/** Reloads the data when the page was built a while ago: a first visit after a quiet spell, or an app left open. */
export default function Fresh({ at }: { at: number }) {
  const router = useRouter();
  useEffect(() => {
    let tries = 0, timer: ReturnType<typeof setTimeout> | undefined;
    // The first request makes the server rebuild the page, so a second one a few seconds later picks it up.
    const check = () => { clearTimeout(timer); if (document.visibilityState === 'visible' && Date.now() - at > OLD && tries < 3) { tries++; router.refresh(); timer = setTimeout(check, 8000); } };
    const back = () => { tries = 0; check(); };
    timer = setTimeout(check, 2500); const each = setInterval(back, OLD); document.addEventListener('visibilitychange', back);
    return () => { clearTimeout(timer); clearInterval(each); document.removeEventListener('visibilitychange', back); };
  }, [at, router]);
  return null;
}
