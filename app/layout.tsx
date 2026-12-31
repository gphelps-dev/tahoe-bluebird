import type { Metadata, Viewport } from 'next';
import { Analytics } from '@vercel/analytics/next';
import { Overpass } from 'next/font/google';
import './globals.css';
const font = Overpass({ subsets: ['latin'], display: 'swap', variable: '--font' });
export const metadata: Metadata = {
  metadataBase: new URL(process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3210'),
  title: { default: 'Lake Tahoe Snow Forecast and Road Conditions | Tahoe Bluebird', template: '%s | Tahoe Bluebird' },
  description: 'Free Lake Tahoe snow forecast for the next 14 days, with live road closures, chain controls, whiteout checks and bluebird odds. No ads.',
  appleWebApp: { capable: true, title: 'Bluebird', statusBarStyle: 'default' },
  openGraph: { siteName: 'Tahoe Bluebird', type: 'website' }, twitter: { card: 'summary_large_image' },
};
export const viewport: Viewport = { themeColor: '#0a5ce0', colorScheme: 'light' };
export default function Layout({ children }: { children: React.ReactNode }) { return <html lang="en" className={font.variable}><body>{children}<Analytics /></body></html>; }
