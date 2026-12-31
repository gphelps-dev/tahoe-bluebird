import type { NextConfig } from 'next';
import { HOME } from './lib/places';
export default { poweredByHeader: false, redirects: async () => [{ source: `/${HOME}`, destination: '/', permanent: true }], rewrites: async () => ({ beforeFiles: [{ source: '/', destination: `/${HOME}` }], afterFiles: [], fallback: [] }), headers: async () => [{ source: '/(.*)', headers: [{ key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }, { key: 'X-Frame-Options', value: 'DENY' }] }] } satisfies NextConfig;
