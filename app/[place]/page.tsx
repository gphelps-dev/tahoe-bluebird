import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Forecast from '@/components/Forecast';
import Fresh from '@/components/Fresh';
import { getBriefing, getSite } from '@/lib/data';
import { preview } from '@/lib/share';
import { HOME, pathFor, placeById } from '@/lib/places';
export const revalidate = 600;
export const maxDuration = 60;
type P = { params: Promise<{ place: string }> };
// Rendered on first visit, then cached: a build never depends on a weather API being up.
export const generateStaticParams = () => [];
export async function generateMetadata({ params }: P): Promise<Metadata> { const p = placeById((await params).place); return p ? { openGraph: preview(p.id), alternates: { canonical: pathFor(p.id) }, title: p.id === HOME ? { absolute: 'Lake Tahoe Snow Forecast and Road Conditions | Tahoe Bluebird' } : `${p.name} Snow Forecast and Road Conditions`, description: p.id === HOME ? 'Free Lake Tahoe snow forecast for the next 14 days, starting with Northstar. Live road closures, chain controls, whiteout checks and bluebird odds. No ads.' : `Free 14-day snow forecast for ${p.name} at ${p.ft.toLocaleString('en-US')} ft, with live road closures, chain controls, whiteout checks and bluebird odds. No ads.` } : {}; }
export default async function Page({ params }: P) {
  const { place } = await params; if (!placeById(place)) notFound();
  const [site, b] = await Promise.all([getSite(), getBriefing()]);
  return <main><Fresh at={Date.now()} /><Forecast site={site} briefing={b} id={place} /></main>;
}
