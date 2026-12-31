import { appIcon } from '@/lib/app-icon';
export const dynamic = 'force-static';
export const dynamicParams = false;
export const generateStaticParams = () => [{ size: '192' }, { size: '512' }];
export const GET = async (_: Request, { params }: { params: Promise<{ size: string }> }) => appIcon(Number((await params).size));
