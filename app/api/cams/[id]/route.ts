import sharp from 'sharp';
import { CAMS, isCard, tooOld } from '@/lib/cams';
export const maxDuration = 20;
const get = (url: string) => fetch(url, { headers: { 'User-Agent': 'tahoe-weather-site' }, cache: 'no-store', signal: AbortSignal.timeout(7000) });
const none = (why: string) => new Response(null, { status: 204, headers: { 'X-Why': why, 'Cache-Control': 'public, max-age=0, s-maxage=60' } });
/** One current road picture. Old, frozen and "unavailable" pictures are refused, because a wrong one could mislead a driver. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!CAMS.some((c) => c.id === id)) return new Response('Not found', { status: 404 });
  try {
    const base = `https://cwwp2.dot.ca.gov/data/d3/cctv/image/${id}`;
    const [now, before] = await Promise.all([get(`${base}/${id}.jpg`), get(`${base}/previous/${id}-1.jpg`).then(async (r) => (r.ok ? Buffer.from(await r.arrayBuffer()) : null)).catch(() => null)]);
    if (!now.ok) return none('down');
    const taken = Date.parse(now.headers.get('last-modified') ?? ''), pic = Buffer.from(await now.arrayBuffer());
    if (tooOld(taken, Date.now())) return none('old');
    if (before?.equals(pic)) return none('frozen');
    const { data, info } = await sharp(pic).resize(160).toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
    if (isCard(data, info.channels)) return none('card');
    return new Response(new Uint8Array(pic), { headers: { 'Content-Type': 'image/jpeg', 'X-Taken': new Date(taken).toISOString(), 'Cache-Control': 'public, max-age=20, s-maxage=60, stale-while-revalidate=60' } });
  } catch { return new Response(null, { status: 502, headers: { 'Cache-Control': 'no-store' } }); }
}
