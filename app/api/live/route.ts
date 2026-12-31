import { getFeed } from '@/lib/data';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;
export async function GET() { const f = await getFeed(); return Response.json(f, { status: f.missing.length === 3 ? 503 : 200, headers: { 'Cache-Control': f.missing.length ? 'public, max-age=0, s-maxage=15' : 'public, max-age=0, s-maxage=45, stale-while-revalidate=45' } }); }
