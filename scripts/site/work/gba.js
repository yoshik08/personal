// The direction and face-button logic is the app's own (src/play/input.js), trimmed.
const DEAD = 0.2, DIAG = 18, HYST = 6, FACE_REACH = 1.5, FACE_BOTH = 0.45;
const root = document.querySelector('.gb');
if (root) {
  const out = root.querySelector('.gb-out'), cv = root.querySelector('.gb-c'), g = cv.getContext('2d');
  const touches = new Map(), keys = new Set();
  let held = new Set();

  const dpad = (t, x, y, r) => {
    const half = Math.min(r.width, r.height) / 2;
    const dx = (x - (r.left + r.width / 2)) / half, dy = (y - (r.top + r.height / 2)) / half;
    if (Math.hypot(dx, dy) < (t.sector == null ? DEAD : DEAD * 0.7)) { t.sector = null; return []; }
    const a = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
    const offFrom = (k) => { const o = Math.abs(a - k * 45); return o > 180 ? 360 - o : o; };
    let s = Math.round(a / 90) % 4 * 2;
    for (const k of [1, 3, 5, 7]) if (offFrom(k) <= DIAG) s = k;
    if (t.sector != null && s !== t.sector) {
      const span = t.sector % 2 === 1 ? DIAG : 45 - DIAG;
      if (offFrom(t.sector) <= span + HYST) s = t.sector;
    }
    t.sector = s;
    return [['Right'], ['Right', 'Down'], ['Down'], ['Down', 'Left'], ['Left'], ['Left', 'Up'], ['Up'], ['Up', 'Right']][s];
  };
  const face = (x, y, zone) => {
    const [b, a] = [...zone.children].map((el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; });
    const da = Math.hypot(x - a.x, y - a.y) / a.r, db = Math.hypot(x - b.x, y - b.y) / b.r;
    if (Math.hypot(x - (a.x + b.x) / 2, y - (a.y + b.y) / 2) < a.r * FACE_BOTH) return ['A', 'B'];
    if (da < FACE_REACH && (db >= FACE_REACH || da <= db)) return ['A'];
    return db < FACE_REACH ? ['B'] : [];
  };

  const commit = () => {
    held = new Set(keys);
    for (const t of touches.values()) for (const b of t.buttons) held.add(b);
    root.querySelectorAll('[data-k]').forEach((el) => el.classList.toggle('on', held.has(el.dataset.k)));
    out.textContent = held.size ? [...held].join(' + ') : 'nothing held';
  };
  root.querySelectorAll('[data-zone]').forEach((zone) => {
    const update = (e) => {
      const t = touches.get(e.pointerId);
      if (!t) return;
      t.buttons = zone.dataset.zone === 'dpad' ? dpad(t, e.clientX, e.clientY, zone.getBoundingClientRect()) : face(e.clientX, e.clientY, zone);
      commit();
    };
    const end = (e) => { if (touches.delete(e.pointerId)) commit(); };
    zone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { zone.setPointerCapture(e.pointerId); } catch {}
      touches.set(e.pointerId, { sector: null, buttons: [] });
      update(e);
    });
    zone.addEventListener('pointermove', update);
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(n, end);
    zone.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  const MAP = { ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', KeyX: 'A', KeyZ: 'B' };
  let seen = false;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(root);
  addEventListener('keydown', (e) => {
    const b = MAP[e.code];
    if (!b || !seen || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault(); keys.add(b); commit();
  });
  addEventListener('keyup', (e) => { if (keys.delete(MAP[e.code])) commit(); });
  addEventListener('blur', () => { keys.clear(); touches.clear(); commit(); });

  const px = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  let x = 110, z = 0, vz = 0, walk = 0, last = 0, camera = 0;
  const frame = (now) => {
    const dt = Math.min((now - last) / 1000 || 0, 0.05); last = now;
    const dir = (held.has('Right') ? 1 : 0) - (held.has('Left') ? 1 : 0);
    x = Math.max(8, Math.min(220, x + dir * 70 * dt));
    camera += (12 + dir * 40) * dt;
    if (dir) walk += dt * 9;
    if (held.has('A') && z === 0) vz = 150;
    vz -= 420 * dt; z = Math.max(0, z + vz * dt); if (z === 0) vz = 0;
    px(held.has('B') ? '#2a1446' : '#0b1230', 0, 0, 240, 160);
    for (let i = 0; i < 46; i++) px((i + Math.floor(now / 500)) % 7 ? '#8fa3d8' : '#fff', ((i * 67 - camera * 0.1) % 240 + 240) % 240, (i * 37) % 88, 1, 1);
    for (let i = -8; i <= 8; i++) px('#f4f1c9', 188 + i, 30 - Math.round(Math.sqrt(64 - i * i)), 1, Math.round(Math.sqrt(64 - i * i)) * 2);
    for (let i = 0; i < 240; i += 2) {
      px('#16305a', i, 96 + Math.sin((i + camera * 0.3) / 31) * 14 + Math.sin((i + camera * 0.3) / 13) * 4, 2, 60);
      px('#14513f', i, 118 + Math.sin((i + camera * 0.7) / 23) * 8, 2, 50);
    }
    px('#a7f03c', 0, 132, 240, 3); px('#3c6b23', 0, 135, 240, 25);
    for (let i = 0; i < 16; i++) px('#2a4d19', ((i * 16 - camera) % 256 + 256) % 256 - 8, 140 + (i % 3) * 5, 7, 3);
    const y = 132 - 18 - z, step = Math.floor(walk) % 2;
    px('#ffd2a6', x + 2, y, 8, 7); px('#000', x + (dir < 0 ? 3 : 7), y + 2, 2, 2);
    px('#ff5d73', x + 1, y + 7, 10, 7); px('#000', x + 2 - step, y + 14, 3, 4); px('#000', x + 7 + step, y + 14, 3, 4);
    if (seen) requestAnimationFrame(frame); else setTimeout(() => requestAnimationFrame(frame), 250);
  };
  requestAnimationFrame(frame);
}
