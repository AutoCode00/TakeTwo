// Draws SVG outlines as drifting points of light.
import { reduced } from './ui.js';

/** shapes: [{ d, x, y, scale, color: 'r,g,b' }] laid out by `layout(w, h)` */
export function mountSpark(canvas, layout) {
  const ctx = canvas.getContext('2d');
  const probe = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  let pts = [], raf = 0, visible = false, w = 0, h = 0;
  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pts = [];
    for (const s of layout(w, h)) {
      probe.setAttribute('d', s.d);
      const len = probe.getTotalLength();
      const n = Math.max(6, Math.round((len * s.scale) / 5));
      for (let i = 0; i < n; i++) {
        const p = probe.getPointAtLength((i / n) * len);
        pts.push({ x: s.x + p.x * s.scale, y: s.y + p.y * s.scale, c: s.color, f: Math.random() * 6.28, v: 0.4 + Math.random() * 1.4, r: 0.6 + Math.random() ** 3 * 1.3 });
      }
    }
    draw(0);
  }
  function draw(t) {
    ctx.clearRect(0, 0, w, h);
    for (const p of pts) {
      const a = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 0.001 * p.v + p.f)) ** 2;
      const x = p.x + Math.sin(t * 0.0006 + p.f) * 0.8, y = p.y + Math.cos(t * 0.0005 + p.f) * 0.8;
      ctx.fillStyle = `rgba(${p.c},${a * 0.16})`;
      ctx.beginPath(); ctx.arc(x, y, p.r * 3.2, 0, 6.29); ctx.fill();
      ctx.fillStyle = `rgba(${p.c},${a})`;
      ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.29); ctx.fill();
    }
  }
  function loop(t) { draw(t); raf = visible ? requestAnimationFrame(loop) : 0; }
  const ro = new ResizeObserver(size);
  ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf && !reduced()) raf = requestAnimationFrame(loop); });
  io.observe(canvas);
  return () => { visible = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
}
