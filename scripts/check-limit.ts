// Manual check against the real store: node --env-file=.env.local scripts/check-limit.ts
import { del, list } from '@vercel/blob';
import { claimQuestion } from '../lib/limit.ts';
const ip = '192.0.2.' + Math.floor(Math.random() * 250);
const before = new Set((await list({ prefix: 'asks/' })).blobs.map((b) => b.url));
console.log('14 at once:', (await Promise.all(Array.from({ length: 14 }, () => claimQuestion(ip)))).sort().join(' '), '| next:', await claimQuestion(ip));
const mine = (await list({ prefix: 'asks/' })).blobs.filter((b) => !before.has(b.url)); await del(mine.map((b) => b.url)); console.log('cleaned', mine.length);
