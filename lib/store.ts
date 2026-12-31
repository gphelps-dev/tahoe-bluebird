import { get, put } from '@vercel/blob';
// Small JSON files the scheduled job writes and pages read. Pages never trigger model spend.
export async function readJson<T>(name: string): Promise<T | null> {
  if (!process.env.BLOB_STORE_ID && !process.env.BLOB_READ_WRITE_TOKEN) return null;
  try {
    const r = await get(`${name}.json`, { access: 'private', useCache: false });
    return r?.stream ? ((await new Response(r.stream).json()) as T) : null;
  } catch (e) { console.error('store read', name, (e as Error).message); return null; }
}
export const writeJson = (name: string, v: unknown) => put(`${name}.json`, JSON.stringify(v), { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json' });
