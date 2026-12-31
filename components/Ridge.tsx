// The mountains themselves are drawn in lib/crest.ts, shared with the link preview.
import { H, W, far, near, p, shade, trees } from '@/lib/crest';
const layer = { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMax slice' } as const;
const PUFF = 'M8 60C-4 60-2 40 14 40C14 22 38 16 48 28C56 4 96 2 104 26C122 14 146 26 142 42C158 42 160 60 146 60Z';
/** Each layer is its own element, so phones can move it without redrawing it. Clouds and wind follow the chosen day. */
export default function Ridge() {
  return (
    <div className="ridge" aria-hidden="true">
      <svg {...layer} className="far"><polygon points={p([...far, [W + 80, H], [-60, H]])} fill="#a9c0dc" />{shade(far, 5, 232).map((s, i) => <polygon key={i} points={s} fill="#8eabd0" />)}</svg>
      {[0, 1, 2, 3].map((i) => <svg key={i} viewBox="0 0 156 62" className={`cloud c${i}`}><path d={PUFF} /></svg>)}
      <svg {...layer} className="near"><polygon points={p([...near, [W + 80, H], [-60, H]])} fill="#f5f9fe" />{shade(near, 11, 270).map((s, i) => <polygon key={i} points={s} fill="#9db8da" />)}</svg>
      <svg {...layer} className="wood"><path d={trees(23, 262, 14, 44)} fill="#4a6b8c" /></svg>
      <svg {...layer} className="wood front"><path d={trees(71, 284, 20, 62)} fill="#123a5c" /></svg>
      <div className="bird"><svg viewBox="0 0 60 44"><path className="wing" d="M30 24C27 12 19 4 8 2C12 11 17 21 26 27Z" fill="#7db4ff" /><path d="M4 27L17 23C22 19 33 18 41 21C44 15 53 15 55 21L60 23L55 25C52 32 38 34 28 31C21 30 12 31 4 33L9 29Z" fill="#fff" /><path d="M32 30C40 32 50 30 54 26C49 26 43 25 36 27Z" fill="#ff9b62" /><circle cx="50.5" cy="20.5" r="1.3" fill="#0b2f63" /><path className="wing" d="M35 24C33 12 27 4 18 0C19 11 22 21 29 28Z" fill="#cfe2ff" /></svg></div>
    </div>
  );
}
