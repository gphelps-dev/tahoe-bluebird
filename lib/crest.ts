// The Sierra crest above the lake, drawn once from a fixed seed so every render matches.
function rng(seed: number) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }
export const W = 1600, H = 300;
function range(seed: number, base: number, amp: number, step: number) {
  const r = rng(seed), pts: [number, number][] = [[-60, base]];
  for (let x = -20, up = true; x < W + 80; x += step * (0.6 + r() * 0.8), up = !up) pts.push([x, up ? base - amp * (0.45 + r() * 0.55) : base - amp * r() * 0.28]);
  return pts;
}
export const p = (a: number[][]) => a.map(([x, y]) => `${x.toFixed(0)},${y.toFixed(0)}`).join(' ');
export function shade(pts: [number, number][], seed: number, floor: number) {
  const r = rng(seed);
  return pts.slice(1, -1).flatMap(([x, y], i) => {
    const [nx, ny] = pts[i + 2]; if (y >= ny) return [];
    const h = floor - y, j = () => (r() - 0.35) * h * 0.22;
    return [p([[x, y], [nx, ny], [nx, floor], [x + j() + h * 0.12, floor], [x + j() + h * 0.02, y + h * 0.72], [x + j() + h * 0.1, y + h * 0.48], [x + j() * 0.5, y + h * 0.24]])];
  });
}
export function trees(seed: number, base: number, min: number, max: number) {
  const r = rng(seed); let d = `M-10 ${H}`;
  for (let x = -10; x < W + 20;) {
    const h = min + r() * r() * (max - min), w = h * 0.36, y = base + Math.sin(x / 130) * 7 + r() * 5;
    d += `L${x.toFixed(0)} ${y.toFixed(0)}L${(x + w * 0.28).toFixed(1)} ${(y - h * 0.38).toFixed(1)}L${(x + w * 0.18).toFixed(1)} ${(y - h * 0.38).toFixed(1)}L${(x + w * 0.5).toFixed(1)} ${(y - h).toFixed(1)}L${(x + w * 0.82).toFixed(1)} ${(y - h * 0.38).toFixed(1)}L${(x + w * 0.72).toFixed(1)} ${(y - h * 0.38).toFixed(1)}L${(x + w).toFixed(1)} ${y.toFixed(0)}`;
    x += w * (0.75 + r() * 0.5);
  }
  return d + `L${W + 20} ${H}Z`;
}
export const far = range(41, 210, 120, 78), near = range(97, 250, 190, 118);
const poly = (pts: string, fill: string) => `<polygon points="${pts}" fill="${fill}"/>`;
const body = (pts: [number, number][]) => p([...pts, [W + 80, H], [-60, H]]);
/** The same mountains as plain SVG, for the picture shown when a link is shared. */
export const crest = () => poly(body(far), '#8fabd0') + shade(far, 5, 232).map((s) => poly(s, '#7796c2')).join('') + poly(body(near), '#f5f9fe') + shade(near, 11, 270).map((s) => poly(s, '#9db8da')).join('') + `<path d="${trees(23, 262, 14, 44)}" fill="#4a6b8c"/><path d="${trees(71, 284, 20, 62)}" fill="#123a5c"/>`;
const wing = (d: string, fill: string, pivot: string, flap: number) => `<g transform="translate(${pivot}) scale(1 ${flap}) translate(${pivot.split(' ').map((n) => -n).join(' ')})"><path d="${d}" fill="${fill}"/></g>`;
/** flap: 1 is wings up, -0.6 is wings down. */
export const bird = (flap = 1) => wing('M30 24C27 12 19 4 8 2C12 11 17 21 26 27Z', '#7db4ff', '28 25', flap) + '<path d="M4 27L17 23C22 19 33 18 41 21C44 15 53 15 55 21L60 23L55 25C52 32 38 34 28 31C21 30 12 31 4 33L9 29Z" fill="#fff"/><path d="M32 30C40 32 50 30 54 26C49 26 43 25 36 27Z" fill="#ff9b62"/><circle cx="50.5" cy="20.5" r="1.3" fill="#0b2f63"/>' + wing('M35 24C33 12 27 4 18 0C19 11 22 21 29 28Z', '#cfe2ff', '32 25', flap);
const rand = rng(7), snow = Array.from({ length: 190 }, () => ({ x: rand() ** 1.7 * 1000, y: rand() * 660, r: 1.4 + rand() * 3.4, o: 0.35 + rand() * 0.5, turn: rand() * 6.28 }));
/** The sky and mountains, then what moves. t runs from 0 to 1 and ends exactly where it began, so the video loops cleanly. */
export const still = () => `<defs><linearGradient id="s" x1="0" y1="0" x2="1" y2=".25"><stop offset="0" stop-color="#26364f"/><stop offset=".5" stop-color="#1f56b0"/><stop offset="1" stop-color="#2f86f6"/></linearGradient><radialGradient id="g" cx=".93" cy=".12" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="1200" height="630" fill="url(#s)"/><rect width="1200" height="630" fill="url(#g)"/><g transform="translate(-180 291) scale(1.13)">${crest()}</g>`;
export const moving = (t = 0, flap = 1) => snow.map((f) => { const y = (f.y + t * 660 * (f.r > 3.4 ? 2 : 1)) % 660, x = f.x + 14 * Math.sin(6.283 * t + f.turn); return `<circle cx="${x.toFixed(1)}" cy="${(y - 15).toFixed(1)}" r="${f.r.toFixed(1)}" fill="#fff" opacity="${((1 - f.x / 1050) * f.o).toFixed(2)}"/>`; }).join('') + `<g transform="translate(985 ${(214 + 9 * Math.sin(6.283 * 2 * t)).toFixed(2)}) scale(2.3)">${bird(flap)}</g>`;
export const sheet = (inside: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">${inside}</svg>`;
