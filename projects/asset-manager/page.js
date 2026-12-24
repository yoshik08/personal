// Ridge as predictor.py does it, on one input: the input is standardised and the intercept is not penalised,
// so (XᵀX + penalty) is diagonal and the closed form is b0 = mean(y), b1 = Σ xs·y / (n + λ).
const root = document.querySelector('.am'), c = root.querySelector('canvas'), g = c.getContext('2d');
const range = root.querySelector('input'), out = root.querySelector('output'), info = root.querySelector('.am-o');
const START = [[25, 48], [40, 62], [55, 58], [70, 92], [85, 80], [100, 118], [120, 104], [140, 150], [160, 138]];
let pts, held = -1, sel = 0;
const W = 960, H = 540, L = 60, B = 50, MAX = 200;
const px = (x) => L + (x / MAX) * (W - L - 20), py = (y) => H - B - (y / MAX) * (H - B - 20);
function fit(lambda) {
  const n = pts.length, mean = pts.reduce((s, p) => s + p[0], 0) / n;
  const std = Math.sqrt(pts.reduce((s, p) => s + (p[0] - mean) ** 2, 0) / n) || 1;
  const b0 = pts.reduce((s, p) => s + p[1], 0) / n;
  const b1 = pts.reduce((s, p) => s + ((p[0] - mean) / std) * p[1], 0) / (n + lambda);
  const at = (x) => b0 + b1 * ((x - mean) / std);
  return { b0, b1, at, mae: pts.reduce((s, p) => s + Math.abs(at(p[0]) - p[1]), 0) / n };
}
function draw() {
  const l = +range.value, f = fit(l);
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#333'; g.lineWidth = 2; g.beginPath(); g.moveTo(L, 20); g.lineTo(L, H - B); g.lineTo(W - 20, H - B); g.stroke();
  g.fillStyle = '#999'; g.font = '20px sans-serif'; g.fillText('days since the service before', L, H - 16);
  g.save(); g.translate(28, H - B); g.rotate(-Math.PI / 2); g.fillText('days until the next', 0, 0); g.restore();
  g.save(); g.beginPath(); g.rect(L, 20, W - L - 20, H - B - 20); g.clip();
  g.strokeStyle = '#b4c6ff'; g.lineWidth = 5; g.beginPath(); g.moveTo(px(0), py(f.at(0))); g.lineTo(px(MAX), py(f.at(MAX))); g.stroke();
  g.lineWidth = 2; g.setLineDash([4, 6]);
  for (const [x, y] of pts) { g.beginPath(); g.moveTo(px(x), py(y)); g.lineTo(px(x), py(f.at(x))); g.stroke(); }
  g.restore();
  pts.forEach(([x, y], i) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(px(x), py(y), 11, 0, 7); g.fill(); if (i === sel && document.activeElement === c) { g.strokeStyle = '#b4c6ff'; g.lineWidth = 3; g.beginPath(); g.arc(px(x), py(y), 18, 0, 7); g.stroke(); } });
  out.textContent = l;
  info.textContent = `intercept ${f.b0.toFixed(1)} days, slope ${f.b1.toFixed(1)} days per standard deviation, average miss ${f.mae.toFixed(1)} days`;
}
const pos = (e) => { const r = c.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H, W / r.width]; };
const clamp = (v) => Math.max(0, Math.min(MAX, v));
const move = (e) => { const [x, y] = pos(e); pts[held] = [clamp(((x - L) / (W - L - 20)) * MAX), clamp(((H - B - y) / (H - B - 20)) * MAX)]; draw(); };
c.addEventListener('pointerdown', (e) => {
  const [x, y, s] = pos(e); let best = 26 * s;
  pts.forEach((p, i) => { const d = Math.hypot(px(p[0]) - x, py(p[1]) - y); if (d < best) { best = d; held = sel = i; } });
  if (held >= 0) { c.setPointerCapture(e.pointerId); move(e); }
});
c.addEventListener('pointermove', (e) => { if (held >= 0) move(e); });
for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, () => { held = -1; });
// Touch: only a finger on a point stops the page from scrolling.
c.addEventListener('touchstart', (e) => { if (held >= 0) e.preventDefault(); }, { passive: false });
c.addEventListener('keydown', (e) => {
  const d = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, 4], ArrowDown: [0, -4] }[e.key];
  if (d) pts[sel] = [clamp(pts[sel][0] + d[0]), clamp(pts[sel][1] + d[1])];
  else if (e.key === '[' || e.key === ']') sel = (sel + (e.key === ']' ? 1 : pts.length - 1)) % pts.length;
  else return;
  e.preventDefault(); draw();
});
c.addEventListener('focus', draw); c.addEventListener('blur', draw);
range.addEventListener('input', draw);
const reset = () => { pts = START.map((p) => [...p]); range.value = 10; draw(); };
root.querySelector('.am-r').addEventListener('click', reset);
reset();
