'use client';
import { useEffect, useRef } from 'react';
/** Snow over the peaks for the chosen day. One small canvas, and it stops whenever it is off screen. */
export default function Snowfall({ amount, wind, wild }: { amount: number; wind: number; wild: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current, g = c?.getContext('2d'); if (!c || !g || !amount) return;
    let W = 0, H = 0, id = 0, last = 0, seen = false;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const size = () => { const k = Math.min(2, devicePixelRatio || 1); W = c.clientWidth; H = c.clientHeight; c.width = W * k; c.height = H * k; g.setTransform(k, 0, 0, k, 0, 0); };
    size();
    const n = Math.round(Math.min(230, (W * H) / 900) * (0.25 + 0.75 * amount) * (wild ? 1.5 : 1));
    const f = Array.from({ length: n }, () => { const z = 0.35 + Math.random() * 0.65; return { x: Math.random() * W, y: Math.random() * H, z, p: Math.random() * 6.3 }; });
    const across = wild ? 190 + wind * 4 : 6 + wind * 1.1, down = wild ? 105 : 34;
    const draw = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; g.clearRect(0, 0, W, H); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round';
      const push = wild ? 0.75 + 0.35 * Math.sin(t / 900) : 1; // blizzards come in gusts
      for (const s of f) {
        const vx = across * s.z * push + (wild ? 0 : Math.sin(t / 1100 + s.p) * 12), vy = down * s.z;
        s.x += vx * dt; s.y += vy * dt; if (s.y > H + 6) { s.y = -6; s.x = Math.random() * W; } if (s.x > W + 14) s.x = -14; else if (s.x < -14) s.x = W + 14;
        g.globalAlpha = (0.35 + 0.6 * s.z) * Math.min(1, Math.max(0, s.y / 26)); // fade in at the top edge
        if (wild) { g.lineWidth = 1 + s.z * 1.3; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - vx * 0.045, s.y - vy * 0.045); g.stroke(); } else { g.beginPath(); g.arc(s.x, s.y, 0.8 + s.z * 1.7, 0, 6.3); g.fill(); }
      }
    };
    const loop = (t: number) => { draw(t); id = requestAnimationFrame(loop); };
    const go = () => { cancelAnimationFrame(id); if (seen && !document.hidden) { last = performance.now(); if (still) draw(last); else id = requestAnimationFrame(loop); } };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); }), ro = new ResizeObserver(() => { size(); if (still) draw(last); });
    io.observe(c); ro.observe(c); document.addEventListener('visibilitychange', go);
    return () => { cancelAnimationFrame(id); io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', go); g.clearRect(0, 0, W, H); };
  }, [amount, wind, wild]);
  return <canvas ref={ref} className="snowfall" aria-hidden="true" />;
}
