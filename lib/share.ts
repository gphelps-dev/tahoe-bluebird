import type { Metadata } from 'next';
import { HOME, placeById } from './places.ts';
/** What each link preview says. The still picture and the short video both use this. */
export const words = (id: string): [string, string] => { const p = placeById(id); return id === 'driving' ? ['Driving to Tahoe', 'Closures, chains and live cameras'] : p && p.id !== HOME ? [p.name, '14-day snow forecast and roads'] : ['Tahoe Bluebird', 'Snow, roads and live cameras']; };
// Next.js leaves video addresses as written, and Messages needs the full one.
const BASE = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3210';
/** iPhone Messages plays this by itself. Everywhere else falls back to the still picture. Made by scripts/share-video.mts. */
export const preview = (id: string): Metadata['openGraph'] => ({ siteName: 'Tahoe Bluebird', type: 'website', videos: [{ url: `${BASE}/share/${id}.mp4`, type: 'video/mp4', width: 1200, height: 630 }] });
