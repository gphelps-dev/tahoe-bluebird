import type { Metadata } from 'next';
import Link from 'next/link';
import Drive, { type Sky } from '@/components/Drive';
import Caution from '@/components/Caution';
import Fresh from '@/components/Fresh';
import Help from '@/components/Help';
import Calls from '@/components/Calls';
import { getDrive } from '@/lib/data';
import type { Typical } from '@/lib/calendar';
import { PLACES } from '@/lib/places';
import typical from '@/lib/typical.json';
import type { Pass } from '@/lib/trip';
import { nextSnow } from '@/lib/official';
import { DRIVES, fresh } from '@/lib/roads';
import { preview } from '@/lib/share';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
export const metadata: Metadata = { openGraph: preview('driving'), alternates: { canonical: '/driving' }, title: 'Tahoe Road Conditions: I-80, US-50 and Donner Pass Chain Controls', description: 'Live closures and chain controls for every main route between the Bay Area and Lake Tahoe: I-80 over Donner Pass, US-50 and Highway 88. Road cameras at Donner Summit, Echo Summit and more. Free, no ads.' };
export default async function Page() {
  const site = await getDrive(), now = Date.now();
  const roads = ['80', '50', '89', '267', '28', '88', '580', '205', '5'].map((id) => fresh(site.roads, id, now));
  const skies: Record<string, Sky> = Object.fromEntries(DRIVES.map((d) => { const day = site.hourly?.[PLACES.findIndex((p) => p.id === d.at)]?.slice(0, 8); return [d.at, { snow: nextSnow(day?.length ? day.reduce((a, b) => a + b.snow, 0) : null, site.official?.[d.at]?.d1), gust: day?.length ? Math.max(...day.map((b) => b.gust)) : null }]; }));
  const today = new Date(now).toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
  const passes: Record<string, Pass> = Object.fromEntries(DRIVES.map((d) => [d.at, { days: (site.places?.find((p) => p.id === d.at)?.days ?? []).map(({ date, snow, pSnow1, pSnow6, gust, low }) => ({ date, snow, pSnow1, pSnow6, gust, low })), usual: (typical as unknown as Record<string, Typical[] | undefined>)[d.at] ?? null }]));
  return <main><Fresh at={now} /><Drive roads={roads} skies={skies} passes={passes} today={today} alerts={site.alerts?.map(({ event, starts, ends, zones }) => ({ event, starts: starts ?? null, ends, zones })) ?? null} header={<div className="bar"><Link className="logo" href="/">Tahoe Bluebird</Link><Link className="drive" href="/driving" aria-current="page">Driving</Link><a className="stuck" href="#stuck">Stuck?</a></div>} />
    <section className="band"><Calls /><Help /><Caution /><p className="note"><Link href="/">Back to the snow forecast</Link></p><p className="note">Made by Gary Phelps.</p></section></main>;
}
