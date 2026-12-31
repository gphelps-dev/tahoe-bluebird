import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Forecast from '@/components/Forecast';
import { getBriefing, getSite } from '@/lib/data';
import { HOME, pathFor, placeById } from '@/lib/places';
export const revalidate = 600;
export const maxDuration = 60;
type P = { params: Promise<{ place: string }> };
// Rendered on first visit, then cached: a build never depends on a weather API being up.
export const generateStaticParams = () => [];
export async function generateMetadata({ params }: P): Promise<Metadata> { const p = placeById((await params).place); return p ? { alternates: { canonical: pathFor(p.id) }, title: p.id === HOME ? { absolute: 'Tahoe Bluebird: when the storm ends and the sky clears' } : `${p.name} snow and bluebird forecast`, description: `14-day snow ranges and bluebird odds for ${p.name} at ${p.ft.toLocaleString()} ft, from four model families weighted by local accuracy.` } : {}; }
export default async function Page({ params }: P) {
  const { place } = await params; if (!placeById(place)) notFound();
  const [site, b] = await Promise.all([getSite(), getBriefing()]);
  return <main><Forecast site={site} briefing={b} id={place} /></main>;
}
