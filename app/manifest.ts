import type { MetadataRoute } from 'next';
import { PLACES, pathFor } from '@/lib/places';
export default function manifest(): MetadataRoute.Manifest {
  const icon = (s: number, purpose: 'any' | 'maskable') => ({ src: `/app-icon/${s}`, sizes: `${s}x${s}`, type: 'image/png', purpose });
  return {
    id: '/', name: 'Tahoe Bluebird', short_name: 'Bluebird', description: 'Snow ranges, bluebird odds and whiteout checks for Lake Tahoe and Reno.',
    start_url: '/', scope: '/', display: 'standalone', background_color: '#0a5ce0', theme_color: '#0a5ce0', categories: ['weather', 'sports'],
    icons: [icon(192, 'any'), icon(512, 'any'), icon(192, 'maskable'), icon(512, 'maskable')],
    shortcuts: PLACES.filter((p) => ['northstar', 'palisades', 'reno'].includes(p.id)).map((p) => ({ name: p.name, url: pathFor(p.id) })),
  };
}
