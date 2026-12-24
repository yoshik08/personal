const c = document.querySelector('.nt-c');
if (c) {
  const x = c.getContext('2d'), SIZE = 11;
  let strokes = [], cur = null, id = null, dots = false;
  // lib/canvas/ink.ts: points in between long segments, so the ink reaches every stored point
  const resample = (pts, max) => {
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], n = Math.min(64, Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / max)));
      for (let k = 1; k <= n; k++) { const t = k / n; out.push([0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * t)); }
    }
    return out;
  };
  // Radius as in perfect-freehand with thinning 0.6. Without a pen, pressure is simulated from speed.
  const nibs = (s) => {
    let p = 0.5, last = null;
    return resample(s.pts, SIZE * 0.9).map(([px, py, pr]) => {
      if (last) {
        if (s.pen) p = pr;
        else { const sp = Math.min(1, Math.hypot(px - last[0], py - last[1]) / SIZE); p = Math.min(1, p + (1 - sp - p) * sp * 0.275); }
      } else if (s.pen) p = pr;
      last = [px, py];
      return [px, py, SIZE * (0.5 - 0.6 * (0.5 - p))];
    });
  };
  const ink = (s) => {
    const n = nibs(s);
    x.fillStyle = x.strokeStyle = '#111'; x.lineCap = 'round';
    for (let i = 0; i < n.length; i++) {
      const [px, py, r] = n[i];
      x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
      if (!i) continue;
      const [ax, ay, ar] = n[i - 1], a = Math.atan2(py - ay, px - ax) + Math.PI / 2, cs = Math.cos(a), sn = Math.sin(a);
      x.beginPath(); x.moveTo(ax + cs * ar, ay + sn * ar); x.lineTo(px + cs * r, py + sn * r); x.lineTo(px - cs * r, py - sn * r); x.lineTo(ax - cs * ar, ay - sn * ar); x.fill();
    }
    if (dots) for (const [px, py] of s.pts) { x.beginPath(); x.arc(px, py, 2.5, 0, 7); x.fillStyle = '#ff3b30'; x.fill(); }
  };
  const draw = () => {
    const w = c.clientWidth, h = c.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
    x.fillStyle = '#0001'; for (let y = 48; y < h; y += 48) x.fillRect(0, y, w, 1);
    strokes.forEach(ink);
  };
  const sample = () => {
    const w = c.clientWidth, h = c.clientHeight, off = (strokes.length % 4) * 24;
    strokes.push({ pen: false, pts: Array.from({ length: 40 }, (_, i) => [w * (0.08 + 0.84 * i / 39), h / 2 + off + Math.sin(i / 39 * Math.PI * 4) * h * 0.2, 0.5]) });
    draw();
  };
  const at = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left - c.clientLeft, e.clientY - r.top - c.clientTop, e.pressure || 0.5]; };
  c.addEventListener('pointerdown', (e) => {
    if (id !== null || e.button) return;
    e.preventDefault(); id = e.pointerId; c.setPointerCapture(id);
    cur = { pen: e.pointerType === 'pen', pts: [at(e)] }; strokes.push(cur); draw();
  });
  c.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    const list = e.getCoalescedEvents?.() ?? [];
    for (const q of list.length ? list : [e]) cur.pts.push(at(q));
    draw();
  });
  for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, (e) => { if (e.pointerId === id) id = null; });
  c.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); sample(); }
    if (e.key === 'Backspace') { e.preventDefault(); strokes.pop(); draw(); }
  });
  c.closest('.nt').addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'undo') strokes.pop();
    if (b.dataset.a === 'clear') strokes = [];
    if (b.dataset.a === 'points') { dots = !dots; b.setAttribute('aria-pressed', dots); }
    draw();
  });
  new ResizeObserver(draw).observe(c);
  sample();
}
