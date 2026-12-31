// Draws the short looping videos for link previews. Run: node scripts/share-video.mts (needs ffmpeg). Rerun after changing a place name or lib/crest.ts.
import { execFile } from 'node:child_process';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { moving, sheet, still } from '../lib/crest.ts';
import { PLACES } from '../lib/places.ts';
import { words } from '../lib/share.ts';
import { ImageResponse } from 'next/dist/compiled/@vercel/og/index.node.js';
const run = promisify(execFile), N = 144, FPS = 24, dir = await mkdtemp(join(tmpdir(), 'share-')), lanes = Math.max(2, Math.floor(availableParallelism() / 2));
const each = async <T,>(list: T[], n: number, f: (x: T) => Promise<unknown>) => { const q = [...list]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await f(q.shift()!); })); };
async function face(weight: number) { const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Overpass:wght@${weight}`)).text(), url = css.match(/url\((https:\/\/fonts\.gstatic\.com[^)]+)\) format\('truetype'\)/)![1]; return { name: 'Overpass', weight, style: 'normal', data: await (await fetch(url)).arrayBuffer() }; }
const el = (style: object, children: unknown) => ({ type: 'div', key: null, props: { style, children } });
try {
  await writeFile(join(dir, 'back.png'), await sharp(Buffer.from(sheet(still()))).png().toBuffer());
  await each([...Array(N).keys()], lanes, async (i) => { const t = i / N, beat = Math.cos(6.283 * 6 * t); await sharp(Buffer.from(sheet(moving(t, 0.25 + 0.75 * beat)))).png({ compressionLevel: 1 }).toFile(join(dir, `f${String(i).padStart(3, '0')}.png`)); });
  const fonts = await Promise.all([face(700), face(900)]); await mkdir('public/share', { recursive: true });
  await each([...PLACES.map((p) => p.id), 'driving'], 3, async (id) => {
    const [title, line] = words(id), own = title === 'Tahoe Bluebird', text = join(dir, `${id}.png`);
    const tree = el({ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', color: '#fff', padding: '56px 72px', fontFamily: 'Overpass' }, [...(own ? [] : [el({ fontSize: 40, fontWeight: 900, marginBottom: 4 }, 'Tahoe Bluebird')]), el({ fontSize: Math.min(136, Math.floor(960 / (title.length * 0.54))), fontWeight: 900, lineHeight: 1.08, letterSpacing: -2 }, title), el({ fontSize: 44, fontWeight: 700, marginTop: 6 }, line)]);
    await writeFile(text, Buffer.from(await new ImageResponse(tree as never, { width: 1200, height: 630, fonts } as never).arrayBuffer()));
    await run('ffmpeg', ['-y', '-v', 'error', '-loop', '1', '-framerate', `${FPS}`, '-i', join(dir, 'back.png'), '-framerate', `${FPS}`, '-i', join(dir, 'f%03d.png'), '-loop', '1', '-framerate', `${FPS}`, '-i', text, '-filter_complex', '[0][1]overlay[a];[a][2]overlay,format=yuv420p', '-frames:v', `${N}`, '-c:v', 'libx264', '-threads', '3', '-preset', 'medium', '-crf', '23', '-movflags', '+faststart', '-an', `public/share/${id}.mp4`]);
  });
} finally { await rm(dir, { recursive: true, force: true }); }
