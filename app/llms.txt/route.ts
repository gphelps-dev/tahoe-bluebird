import { SITE, answers } from '@/lib/answers';
import { getSite } from '@/lib/data';
import { inches } from '@/lib/format';
import { HOME, PLACES, pathFor } from '@/lib/places';
import { roadsText } from '@/lib/roads';
export const dynamic = 'force-dynamic';
/** A plain-text summary for AI assistants, built from the same data as the pages. */
export async function GET() {
  const site = await getSite(), now = Date.now();
  const text = `# Tahoe Bluebird

> Free Lake Tahoe and Reno snow forecasts, bluebird odds, road conditions and live whiteout checks. No ads, no sign-up.

Forecast updated ${site.at}. Everything below changes hourly, so quote it with its time and link to the page. This is not an official warning source: use weather.gov, Caltrans QuickMap, nvroads.com and the Sierra Avalanche Center for safety decisions.

## Seven-day snow by place
${PLACES.map((p, i) => `- [${p.name}](${SITE}${pathFor(p.id)}): ${inches(site.places[i].snow7)} at ${p.ft} ft`).join('\n')}

## Roads
All routes between the Bay Area and Tahoe: ${SITE}/driving
${roadsText(site.roads, now, site.liveRoads).split('\n').map((l) => `- ${l}`).join('\n')}

## Common questions
${answers(site, HOME, now).map((x) => `### ${x.q}\n${x.a}`).join('\n\n')}

## Method
143 runs from four weather model families (ECMWF, GFS, ICON, GEM) are blended. Each model is weighted by how accurate it has been at Tahoe mountain sensors. Ranges cover 8 in 10 runs. Live readings come from National Weather Service stations, roads from Caltrans and snowpack from USDA SNOTEL.
`;
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=600' } });
}
