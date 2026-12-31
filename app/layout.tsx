import type { Metadata, Viewport } from 'next';
import { Overpass } from 'next/font/google';
import './globals.css';
const font = Overpass({ subsets: ['latin'], display: 'swap', variable: '--font' });
export const metadata: Metadata = {
  metadataBase: new URL(process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3210'),
  title: { default: 'Tahoe Bluebird: when the storm ends and the sky clears', template: '%s | Tahoe Bluebird' },
  description: 'Lake Tahoe weather from four model families, weighted by how accurate each has been here. Snow ranges, bluebird odds and live whiteout checks.',
  appleWebApp: { capable: true, title: 'Bluebird', statusBarStyle: 'default' },
  openGraph: { siteName: 'Tahoe Bluebird', type: 'website' }, twitter: { card: 'summary_large_image' },
};
export const viewport: Viewport = { themeColor: '#0a5ce0', colorScheme: 'light' };
export default function Layout({ children }: { children: React.ReactNode }) { return <html lang="en" className={font.variable}><body>{children}</body></html>; }
