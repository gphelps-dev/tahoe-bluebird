import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/answers';
import { getForecasts } from '@/lib/data';
import { PLACES, pathFor } from '@/lib/places';
export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const at = await getForecasts().then((f) => f.at, () => undefined); // still list the pages if the forecast is down
  return [...PLACES.map((p) => pathFor(p.id)), '/driving'].map((path) => ({ url: SITE + path, lastModified: at, changeFrequency: 'hourly' }));
}
