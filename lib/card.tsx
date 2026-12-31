import { ImageResponse } from 'next/og';
import { moving, sheet, still } from './crest';
/** The picture shown when someone shares a link. It carries no live numbers, because phones keep old previews for days. */
const size = { width: 1200, height: 630 }, contentType = 'image/png';
/** The site's own typeface. The picture still draws, in a plain one, if it cannot be loaded. */
async function face(weight: number, text: string) {
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Overpass:wght@${weight}&text=${encodeURIComponent(text)}`, { signal: AbortSignal.timeout(5000) })).text(), url = css.match(/url\((https:\/\/fonts\.gstatic\.com[^)]+)\) format\('(?:truetype|opentype|woff)'\)/)?.[1];
    return url ? [{ name: 'Overpass', data: await (await fetch(url, { signal: AbortSignal.timeout(5000) })).arrayBuffer(), weight: weight as 700 | 900, style: 'normal' as const }] : [];
  } catch { return []; }
}
export async function card(title: string, line: string) {
  const brand = 'Tahoe Bluebird', own = title === brand, fonts = (await Promise.all([face(900, title + brand), face(700, line)])).flat();
  return new ImageResponse(<div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', color: '#fff', padding: '56px 72px', position: 'relative', fontFamily: 'Overpass' }}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={`data:image/svg+xml;base64,${Buffer.from(sheet(still() + moving())).toString('base64')}`} width={1200} height={630} alt="" style={{ position: 'absolute', left: 0, top: 0 }} />
    {!own && <div style={{ fontSize: 40, fontWeight: 900, marginBottom: 4 }}>{brand}</div>}
    <div style={{ fontSize: Math.min(136, Math.floor(960 / (title.length * 0.54))), fontWeight: 900, lineHeight: 1.08, letterSpacing: -2 }}>{title}</div>
    <div style={{ fontSize: 44, fontWeight: 700, marginTop: 6 }}>{line}</div></div>, { ...size, ...(fonts.length && { fonts }) });
}
