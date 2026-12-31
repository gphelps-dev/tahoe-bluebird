import { card } from '@/lib/card';
import { words } from '@/lib/share';
export const size = { width: 1200, height: 630 }, contentType = 'image/png', alt = 'Tahoe Bluebird: snow forecast and road conditions';
export default async function Og({ params }: { params: Promise<{ place: string }> }) { return card(...words((await params).place)); }
