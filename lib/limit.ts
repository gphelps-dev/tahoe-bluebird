import { createHash } from 'node:crypto';
import { del, list, put } from '@vercel/blob';
import { ymd } from './sources.ts';
export const QUESTIONS_PER_DAY = 10; // per visitor, Pacific time

/** IPv6 homes get a whole /64, so count that as one visitor. */
export function visitor(ip: string): string {
  if (!ip.includes(':') || ip.includes('.')) return ip.split(':').at(-1)!;
  const [a, b = ''] = ip.split('::'), head = a.split(':').filter(Boolean), tail = b.split(':').filter(Boolean);
  const full = ip.includes('::') ? [...head, ...Array(Math.max(0, 8 - head.length - tail.length)).fill('0'), ...tail] : head;
  return full.slice(0, 4).map((x) => x.toLowerCase().replace(/^0+(?=.)/, '')).join(':');
}
/**
 * Claims one of today's question slots. Creating a file that already exists fails, so two
 * simultaneous questions can never share a slot. Only a salted daily hash of the address is kept.
 */
export async function claimQuestion(ip: string): Promise<'ok' | 'spent' | 'down'> {
  const day = ymd(new Date()), who = createHash('sha256').update(`${day}|${visitor(ip)}|${process.env.BLOB_READ_WRITE_TOKEN ?? ''}`).digest('hex').slice(0, 32);
  try {
    const used = (await list({ prefix: `asks/${day}/${who}/` })).blobs.length;
    for (let n = used + 1; n <= QUESTIONS_PER_DAY; n++) {
      try { await put(`asks/${day}/${who}/${n}`, '1', { access: 'private', addRandomSuffix: false, allowOverwrite: false }); return 'ok'; } catch (e) { if (!/already exists/i.test((e as Error).message)) throw e; }
    }
    return 'spent';
  } catch (e) { console.error('question limit', (e as Error).message); return 'down'; }
}
export async function clearOldQuestions() {
  const day = ymd(new Date()), old = (await list({ prefix: 'asks/', limit: 1000 })).blobs.filter((b) => !b.pathname.startsWith(`asks/${day}/`));
  if (old.length) await del(old.map((b) => b.url));
}
