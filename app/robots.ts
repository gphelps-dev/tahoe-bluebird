import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/answers';
// Search and AI crawlers are all welcome; only the API is off limits.
export default function robots(): MetadataRoute.Robots { return { rules: { userAgent: '*', allow: '/', disallow: '/api/' }, sitemap: `${SITE}/sitemap.xml` }; }
