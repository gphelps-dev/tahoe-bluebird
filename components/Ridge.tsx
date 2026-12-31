// The Sierra crest above the lake, drawn once from a fixed seed so every render matches.
function rng(seed: number) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }
const W = 1600, H = 300;
function range(seed: number, base: number, amp: number, step: number) {
  const r = rng(seed), pts: [number, number][] = [[-60, base]];
  for (let x = -20, up = true; x < W + 80; x += step * (0.6 + r() * 0.8), up = !up) pts.push([x, up ? base - amp * (0.45 + r() * 0.55) : base - amp * r() * 0.28]);
  return pts;
}
const p = (a: number[][]) => a.map(([x, y]) => `${x.toFixed(0)},${y.toFixed(0)}`).join(' ');
function shade(pts: [number, number][], seed: number, floor: number) {
  const r = rng(seed);
  return pts.slice(1, -1).flatMap(([x, y], i) => {
    const [nx, ny] = pts[i + 2]; if (y >= ny) return [];
    const h = floor - y, j = () => (r() - 0.35) * h * 0.22;
    return [p([[x, y], [nx, ny], [nx, floor], [x + j() + h * 0.12, floor], [x + j() + h * 0.02, y + h * 0.72], [x + j() + h * 0.1, y + h * 0.48], [x + j() * 0.5, y + h * 0.24]])];
  });
}
function trees(seed: number, base: number, min: number, max: number) {
  const r = rng(seed); let d = `M-10 ${H}`;
  for (let x = -10; x < W + 20;) {
    const h = min + r() * r() * (max - min), w = h * 0.36, y = base + Math.sin(x / 130) * 7 + r() * 5;
    d += `L${x.toFixed(0)} ${y.toFixed(0)}L${(x + w * 0.28).toFixed(1)} ${(y - h * 0.38).toFixed(1)}L${(x + w * 0.18).toFixed(1)} ${(y - h * 0.38).toFixed(1)}L${(x + w * 0.5).toFixed(1)} ${(y - h).toFixed(1)}L${(x + w * 0.82).toFixed(1)} ${(y - h * 0.38).toFixed(1)}L${(x + w * 0.72).toFixed(1)} ${(y - h * 0.38).toFixed(1)}L${(x + w).toFixed(1)} ${y.toFixed(0)}`;
    x += w * (0.75 + r() * 0.5);
  }
  return d + `L${W + 20} ${H}Z`;
}
const far = range(41, 210, 120, 78), near = range(97, 250, 190, 118);
export default function Ridge() {
  return (
    <svg className="ridge" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <polygon points={p([...far, [W + 80, H], [-60, H]])} fill="#a9c0dc" />
      {shade(far, 5, 232).map((s, i) => <polygon key={i} points={s} fill="#8eabd0" />)}
      <polygon points={p([...near, [W + 80, H], [-60, H]])} fill="#f5f9fe" />
      {shade(near, 11, 270).map((s, i) => <polygon key={i} points={s} fill="#9db8da" />)}
      <path d={trees(23, 262, 14, 44)} fill="#4a6b8c" />
      <path d={trees(71, 284, 20, 62)} fill="#123a5c" />
    </svg>
  );
}
