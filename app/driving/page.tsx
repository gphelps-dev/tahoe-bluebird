import type { Metadata } from 'next';
import Link from 'next/link';
import Drive, { type Sky } from '@/components/Drive';
import Fresh from '@/components/Fresh';
import Help from '@/components/Help';
import { getDrive } from '@/lib/data';
import { PLACES } from '@/lib/places';
import { DRIVES, fresh } from '@/lib/roads';
export const revalidate = 600;
export const maxDuration = 60;
export const metadata: Metadata = { alternates: { canonical: '/driving' }, title: 'Tahoe Road Conditions: I-80, US-50 and Donner Pass Chain Controls', description: 'Live closures and chain controls for every main route between the Bay Area and Lake Tahoe: I-80 over Donner Pass, US-50 and Highway 88. Compare routes both ways. Free, no ads.' };
export default async function Page() {
  const site = await getDrive(), now = Date.now();
  const roads = ['80', '50', '89', '267', '28', '88', '580', '205', '5'].map((id) => fresh(site.roads, id, now));
  const skies: Record<string, Sky> = Object.fromEntries(DRIVES.map((d) => { const day = site.hourly?.[PLACES.findIndex((p) => p.id === d.at)]?.slice(0, 8); return [d.at, day?.length ? { snow: day.reduce((a, b) => a + b.snow, 0), gust: Math.max(...day.map((b) => b.gust)) } : null]; }));
  return <main><Fresh at={now} /><Drive roads={roads} skies={skies} header={<div className="bar"><Link className="logo" href="/">Tahoe Bluebird</Link><Link className="drive" href="/driving" aria-current="page">Driving</Link><a className="stuck" href="#stuck">Stuck?</a></div>} />
    <section className="band" style={{ paddingTop: 0 }}><Help /><p className="note"><Link href="/">Back to the snow forecast</Link></p></section></main>;
}
