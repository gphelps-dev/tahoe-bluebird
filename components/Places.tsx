'use client';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { PLACES, pathFor } from '@/lib/places';
/** Fixed order, Reno last. On phones the current tab is scrolled into view rather than moved. */
export default function Places({ id }: { id: string }) {
  const nav = useRef<HTMLElement>(null);
  useEffect(() => { const n = nav.current, a = n?.querySelector<HTMLElement>('[aria-current]'); if (n && a) n.scrollLeft = a.offsetLeft - (n.clientWidth - a.offsetWidth) / 2; }, [id]);
  return <nav className="places" ref={nav} aria-label="Places">{PLACES.map((p) => <Link key={p.id} href={pathFor(p.id)} aria-current={p.id === id ? 'page' : undefined} scroll={false}>{p.name}</Link>)}</nav>;
}
