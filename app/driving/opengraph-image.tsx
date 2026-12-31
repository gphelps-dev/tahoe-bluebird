import { card } from '@/lib/card';
import { words } from '@/lib/share';
export const size = { width: 1200, height: 630 }, contentType = 'image/png', alt = 'Tahoe Bluebird: driving to Tahoe';
export default function Og() { return card(...words('driving')); }
