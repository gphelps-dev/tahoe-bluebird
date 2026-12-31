'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { PLACES, pathFor } from '@/lib/places';
/** Tabs in a fixed order, Reno last. Phones get the system picker instead, so every place is one tap away. */
export default function Places({ id }: { id: string }) {
  const router = useRouter(), [loading, go] = useTransition();
  return <>
    <nav className="places" aria-label="Places">{PLACES.map((p) => <Link key={p.id} href={pathFor(p.id)} aria-current={p.id === id ? 'page' : undefined} scroll={false}>{p.name}</Link>)}</nav>
    <label className="pick" data-loading={loading || undefined}><span className="sr">Mountain or town</span>
      <select key={id} defaultValue={id} onChange={(e) => { const to = pathFor(e.target.value); go(() => router.push(to, { scroll: false })); }}>{PLACES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
  </>;
}
