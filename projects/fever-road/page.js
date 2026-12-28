// The road of Fever Road in small: positions and turns are summed up along the way, exactly as src/render/path.ts does it, and
// everything that stands on the straight strip is sent through them.
const c = document.querySelector('.fr-c'), g = c.getContext('2d'), W = c.width, H = c.height;
// drawn in its own units, as fine as the screen is
const fine = () => { const k = Math.min(3, Math.max(1, c.clientWidth * (devicePixelRatio || 1) / W)); if (c.width !== Math.round(W * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); } g.setTransform(c.width / W, 0, 0, c.height / H, 0, 0); };
const N = 150, DS = 1.5, INK = '#9763ff';
let yaw = 0.35, pitch = 0.1, gy = 0.35, gp = 0.1, way = 'calm', mix = { loop: 0, screw: 0 }, run = 0, seen = false, last = 0;
const mul = (a, b) => { const o = []; for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) o.push(a[r * 3] * b[q] + a[r * 3 + 1] * b[q + 3] + a[r * 3 + 2] * b[q + 6]); return o; };
const rx = (a) => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
const ry = (a) => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
const rz = (a) => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1];
const put = (m, p, x, y) => [p[0] + m[0] * x + m[1] * y, p[1] + m[3] * x + m[4] * y, p[2] + m[6] * x + m[7] * y];
function table() {
  let m = [1, 0, 0, 0, 1, 0, 0, 0, 1], p = [0, 0, 0]; const t = [];
  for (let i = 0; i < N; i++) {
    t.push([m, p]);
    const s = (i + run) * DS, u = i / N, on = Math.min(1, i / 14);
    const wave = Math.sin(s * 0.045) * 0.6 + 0.8, inLoop = i > 26 && i < 82 ? Math.sin(((i - 26) / 56) * Math.PI) ** 0.5 : 0;
    m = mul(m, ry(-(yaw * wave * 0.05 * on + inLoop * mix.loop * 0.012)));
    m = mul(m, rx(pitch * Math.sin(s * 0.06 + 1) * 0.07 * on + inLoop * mix.loop * 0.143));
    m = mul(m, rz((i > 14 && i < 100 ? 0.075 : 0) * mix.screw + yaw * 0.004 * on * (u < 0.4 ? 1 : -0.6)));
    p = [p[0] - m[2] * DS, p[1] - m[5] * DS, p[2] - m[8] * DS];
  }
  return t;
}
const see = (q) => { const z = -(q[2] - 7.5), y = q[1] - 4.1; if (z < 0.4) return null; const a = 0.13, zz = z * Math.cos(a) - y * Math.sin(a), yy = y * Math.cos(a) + z * Math.sin(a); if (zz < 0.4) return null; return [W * 0.5 + (q[0] / zz) * 760, H * 0.5 - (yy / zz) * 760, zz]; };
const quad = (a, b, d, e, col) => { if (!a || !b || !d || !e) return; g.fillStyle = col; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(d[0], d[1]); g.lineTo(e[0], e[1]); g.fill(); };
const things = (i) => { const k = i + Math.floor(run); return k % 23 === 0 ? [-2.4, 1.6] : k % 23 === 11 ? [1.6, 2.4] : null; };
function draw() {
  fine(); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const t = table(), w = 5, f = run % 1;
  const at = (i, x, y) => { const a = t[i], b = t[Math.min(N - 1, i + 1)], p = put(a[0], a[1], x, y), q = put(b[0], b[1], x, y); return see([p[0] + (q[0] - p[0]) * (1 - f), p[1] + (q[1] - p[1]) * (1 - f), p[2] + (q[2] - p[2]) * (1 - f)]); };
  const parts = [];
  for (let i = 0; i < N - 2; i++) { const o = at(i, 0, 0); if (o) parts.push([o[2], i]); }
  parts.sort((a, b) => b[0] - a[0]);
  for (const [z, i] of parts) {
    const fog = Math.max(0, 1 - z / 190), odd = (i + Math.floor(run)) % 6 < 3, L = (v) => `rgb(${(151 * v) | 0} ${(99 * v) | 0} ${(255 * v) | 0})`;
    quad(at(i, -w, 0), at(i, w, 0), at(i + 1, w, 0), at(i + 1, -w, 0), L(fog * (odd ? 0.34 : 0.22)));
    for (const s of [-1, 1]) quad(at(i, s * w, 0), at(i, s * (w - 0.35), 0), at(i + 1, s * (w - 0.35), 0), at(i + 1, s * w, 0), `rgb(${(255 * fog) | 0} ${(255 * fog) | 0} ${(255 * fog) | 0})`);
    if (odd) quad(at(i, -0.12, 0), at(i, 0.12, 0), at(i + 1, 0.12, 0), at(i + 1, -0.12, 0), L(fog));
    const o = things(i);
    if (o) quad(at(i, o[0] - 0.8, 0), at(i, o[0] + 0.8, 0), at(i, o[0] + 0.8, o[1]), at(i, o[0] - 0.8, o[1]), `rgb(${(255 * fog) | 0} ${(176 * fog) | 0} ${(31 * fog) | 0})`);
    if ((i + Math.floor(run)) % 8 === 0) for (const s of [-1, 1]) quad(at(i, s * (w + 1), 0), at(i, s * (w + 1.25), 0), at(i, s * (w + 1.25), 3), at(i, s * (w + 1), 3), L(fog));
  }
  // The same road as the rules see it
  const y = H - 74, h = 44, x0 = 40, x1 = W - 40; g.fillStyle = '#000'; g.fillRect(0, H - 118, W, 118);
  g.fillStyle = '#25193f'; g.fillRect(x0, y, x1 - x0, h); g.fillStyle = '#fff'; g.fillRect(x0, y, x1 - x0, 3); g.fillRect(x0, y + h - 3, x1 - x0, 3);
  g.font = '500 22px Text, sans-serif'; g.fillStyle = '#fff'; g.fillText('What the rules see', x0, y - 16);
  for (let i = 0; i < N; i++) { const o = things(i), x = x0 + ((i + 1 - f) / N) * (x1 - x0); if (o) { g.fillStyle = '#ffb01f'; g.fillRect(x - 5, y + h / 2 + (o[0] / w) * (h / 2) - 5, 10, 10); } else if ((i + Math.floor(run)) % 6 < 3) { g.fillStyle = INK; g.fillRect(x, y + h / 2 - 1.5, (x1 - x0) / N, 3); } }
}
function frame(now) {
  if (!seen) { last = 0; return; }
  requestAnimationFrame(frame);
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
  const k = 1 - Math.exp(-dt * 6); yaw += (gy - yaw) * k; pitch += (gp - pitch) * k;
  for (const n of ['loop', 'screw']) mix[n] += ((way === n ? 1 : 0) - mix[n]) * (1 - Math.exp(-dt * 2.6));
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) run += dt * 16;
  draw();
}
new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) requestAnimationFrame(frame); }).observe(c);
let hold = false;
c.addEventListener('pointerdown', (e) => { hold = true; c.setPointerCapture(e.pointerId); });
c.addEventListener('pointerup', () => { hold = false; });
c.addEventListener('pointermove', (e) => { if (!hold) return; const r = c.getBoundingClientRect(); gy = ((e.clientX - r.left) / r.width - 0.5) * 2.4; gp = -((e.clientY - r.top) / r.height - 0.5) * 3; });
document.querySelectorAll('.fr-b button').forEach((b) => b.addEventListener('click', () => { way = b.dataset.w; if (way === 'calm') { gy = 0; gp = 0; } else { gy = way === 'loop' ? 0.12 : 0.05; gp = 0; } }));
