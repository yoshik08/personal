// Cadence's karaoke timing on an invented song. The easing, the stack layout, the box that snaps onto a word
// and the letter-by-letter rule are ported from src/lyrics_view.rs. The tune is made here, when asked for.
const root = document.querySelector('.cd');
const c = root.querySelector('canvas'), g = c.getContext('2d');
const LINES = ['No Electron underneath,', 'no browser in disguise.', 'One file, twenty-two megabytes,', 'and nothing to install.', 'It starts in under a second', 'and stays out of the way.', 'Gapless, three-twenty,', 'and every word on time.'];
const BEAT = 2350, LOOK_AHEAD = 70, PERSPECTIVE = 1200;
const rnd = (i, salt) => { const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.547; return x - Math.floor(x); };
const lines = [], words = [];
LINES.forEach((text, li) => {
  const ws = text.split(' '), all = ws.reduce((a, w) => a + w.length + 1.5, 0);
  let at = 900 + li * BEAT;
  const line = { text, words: [], start: at };
  for (const w of ws) {
    const d = (1900 * (w.length + 1.5)) / all, i = words.length;
    const word = { text: w, li, start: at, end: at + d * 0.92, jx: rnd(i, 1) * 2 - 1, jr: rnd(i, 2) * 2 - 1, tilt: (rnd(i, 3) * 2 - 1) * 3.2 };
    words.push(word); line.words.push(word); at += d;
  }
  lines.push(line);
});
words.forEach((w, i) => { const next = words[i + 1] ? words[i + 1].start : Infinity; w.endEff = Math.max(w.start + 80, Math.min(w.end + 140, next)); });
const END = 900 + LINES.length * BEAT + 500;

const tab = (a, x) => { const n = a.length - 1; if (x >= n) return a[n]; const i = Math.max(0, Math.floor(x)); return a[i] + (a[i + 1] - a[i]) * (x - i); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const outBack = (p) => 1 + 2.9 * (p - 1) ** 3 + 1.9 * (p - 1) ** 2;
const find = (pos) => { let i = -1; while (i + 1 < words.length && words[i + 1].start <= pos) i++; return i; };

let pos = 1500, playing = true, rate = 1, cursor = find(1500), last = 0, seen = false, held = false, ac = null, sound = false, sung = -1, W = 0, H = 0, dpr = 1;
const still = matchMedia('(prefers-reduced-motion: reduce)');

// The tune: one soft note a word, on a five-note scale.
const SCALE = [261.63, 293.66, 329.63, 392, 440, 523.25];
function note(i) {
  if (!sound || !ac) return;
  const w = words[i], t = ac.currentTime, dur = Math.min(0.9, (w.end - w.start) / 1000 / rate + 0.12);
  const tone = (f, type, vol, len) => {
    const o = ac.createOscillator(), v = ac.createGain();
    o.type = type; o.frequency.value = f;
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + 0.012); v.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len + 0.02);
  };
  const step = [0, 2, 3, 4, 3, 2, 1, 3, 5, 4, 2, 0];
  tone(SCALE[step[(i + w.li) % step.length]], 'triangle', 0.16, dur);
  if (w === lines[w.li].words[0]) tone([130.81, 98, 110, 87.31][w.li % 4], 'sine', 0.22, 1.6 / rate);
}

function move(dt) {
  if (playing && !held) { pos += dt * rate; if (pos > END) { pos = 0; cursor = -0.9; sung = -1; } }
  const a = find(pos + LOOK_AHEAD);
  let target = -0.9, tau = 120;
  if (a >= 0) {
    target = a;
    const cur = words[a], next = words[a + 1];
    if (next) {
      const endA = Math.min(cur.end, next.start), gap = next.start - endA;
      tau = clamp((next.start - cur.start) * 0.2, 30, 80);
      if (gap > 260) { const p = clamp((pos - (endA + 120)) / (gap - 120), 0, 1); target += 0.28 * p * p; }
    }
  }
  if (still.matches || Math.abs(target - cursor) > 7) cursor = target;
  else cursor += (target - cursor) * (1 - Math.exp((-dt * rate) / tau));
  const now = find(pos);
  if (now !== sung) { if (playing && !held && now === sung + 1) note(now); sung = now; }
}

const font = (px, w = 800) => { g.font = `${w} ${px}px "Bricolage Grotesque", system-ui, sans-serif`; };
function stage(h) {
  const u = Math.min(W, h * 1.2), fs = clamp(u * 0.17, 40, 130);
  const glow = g.createRadialGradient(W / 2, h * 0.5, 0, W / 2, h * 0.5, W * 0.34);
  glow.addColorStop(0, 'rgba(255,61,139,.22)'); glow.addColorStop(1, 'rgba(255,61,139,0)');
  g.fillStyle = glow; g.fillRect(0, 0, W, h);
  const ci = Math.round(cursor), list = [];
  for (let i = Math.max(0, ci - 4); i <= Math.min(words.length - 1, ci + 4); i++) list.push([Math.abs(i - cursor), i]);
  list.sort((a, b) => b[0] - a[0]);
  font(fs);
  g.letterSpacing = `${-0.05 * fs}px`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [ak, i] of list) {
    const w = words[i], k = i - cursor, up = k < 0, near = Math.min(ak, 1), sign = Math.sign(k);
    const width = g.measureText(w.text).width;
    const fit = Math.min(1, (W * 0.86) / (width + fs * 0.56));
    const s = tab(up ? [1, 0.5, 0.33, 0.24, 0.2] : [1, 0.46, 0.3, 0.22, 0.2], ak) * fit;
    const o = tab(up ? [1, 0.62, 0.26, 0.06, 0] : [1, 0.5, 0.2, 0.05, 0], ak);
    if (o < 0.02) continue;
    const y = sign * (u * 0.2 * near + u * 0.11 * Math.max(ak - 1, 0));
    const x = w.jx * W * 0.12 * (0.45 + 0.55 * near);
    const z = -ak * u * 0.1, pk = PERSPECTIVE / (PERSPECTIVE - z);
    g.save();
    g.translate(W / 2 + x * pk, h * 0.47 + (h * 0.03 + y) * pk);
    g.rotate((w.jr * 2.5 * Math.PI) / 180);
    g.scale(s * pk, s * pk);
    g.globalAlpha = o;
    let color = 'rgba(255,255,255,.36)';
    if (pos >= w.start) {
      let bp, ha;
      if (pos < w.endEff) { bp = outBack(clamp((pos - w.start) / 110, 0, 1)); ha = 1; color = '#fff'; }
      else {
        const q = clamp((pos - w.endEff) / 80, 0, 1); bp = 1 - q * 0.45; ha = 1 - q;
        const m = clamp((pos - w.endEff) / 160, 0, 1);
        color = `rgb(${(255 - 41 * m) | 0},${(255 - 111 * m) | 0},${(255 - 147 * m) | 0})`;
      }
      if (ha > 0) {
        g.save();
        g.globalAlpha = o * ha;
        g.translate((1 - bp) * -0.1 * fs, 0);
        g.rotate((w.tilt * Math.PI) / 180);
        g.scale(0.86 + 0.14 * bp, 0.9 + 0.1 * bp);
        g.fillStyle = '#ff3d8b';
        g.beginPath(); g.roundRect(-width / 2 - fs * 0.22, -fs * 0.56, width + fs * 0.44, fs * 1.12, fs * 0.22); g.fill();
        g.restore();
      }
    }
    g.fillStyle = color;
    g.fillText(w.text, 0, fs * 0.04);
    g.restore();
  }
  g.letterSpacing = '0px';
}

// The line being sung, lit letter by letter, and under it the clock it is read from.
function strip(top, h) {
  let li = 0;
  while (li + 1 < lines.length && lines[li + 1].start <= pos) li++;
  const line = lines[li], next = lines[li + 1];
  const lineEnd = next ? next.start : line.start + 8000;
  const pad = Math.max(16, W * 0.03);
  g.fillStyle = '#131315'; g.fillRect(0, top, W, h);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  let size = clamp(W * 0.04, 22, 44);
  font(size, 700);
  size *= Math.min(1, (W - pad * 2) / g.measureText(line.text).width);
  font(size, 700);
  let x = pad;
  const space = g.measureText(' ').width;
  const endOf = (j) => (line.words[j + 1] ? line.words[j + 1].start : lineEnd);
  line.words.forEach((w, j) => {
    for (let k = 0; k < w.text.length; k++) {
      // letter k of n lights at start + (next word's start - start) * k / n
      g.fillStyle = pos >= w.start + ((endOf(j) - w.start) * k) / w.text.length ? '#fff' : 'rgba(255,255,255,.3)';
      g.fillText(w.text[k], x, top + h * 0.32);
      x += g.measureText(w.text[k]).width;
    }
    x += space;
  });
  const t0 = line.start - 200, span = BEAT + 200, X = (t) => pad + ((t - t0) / span) * (W - pad * 2);
  const y = top + h * 0.46, bh = h * 0.22;
  g.textBaseline = 'middle';
  line.words.forEach((w, j) => {
    const a = X(w.start), b = X(Math.min(w.endEff, t0 + span)), on = pos >= w.start && pos < w.endEff;
    g.fillStyle = on ? '#ff3d8b' : '#2c2c31';
    g.beginPath(); g.roundRect(a, y, Math.max(3, b - a - 2), bh, 5); g.fill();
    g.fillStyle = on ? '#fff' : 'rgba(255,255,255,.6)';
    for (let k = 0; k < w.text.length; k++) g.fillRect(X(w.start + ((Math.min(endOf(j), t0 + span) - w.start) * k) / w.text.length), y + bh + 4, 2, 7);
    font(Math.min(15, bh * 0.55), 600);
    if (g.measureText(w.text).width < b - a - 8) g.fillText(w.text, a + 6, y + bh / 2);
  });
  g.fillStyle = '#1ed760';
  g.fillRect(X(clamp(pos, t0, t0 + span)) - 1.5, y - 8, 3, bh + 22);
  font(13, 600);
  g.textBaseline = 'alphabetic';
  g.fillStyle = 'rgba(255,255,255,.55)';
  g.fillText(`${(pos / 1000).toFixed(2)} s`, pad, top + h - 12);
  g.textAlign = 'right';
  g.fillText(W > 560 ? 'blocks: the box on a word. ticks: each letter' : 'drag to scrub', W - pad, top + h - 12);
}

function draw() {
  if (!W) return;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#050507'; g.fillRect(0, 0, W, H);
  const sh = H - clamp(H * 0.34, 150, 190);
  g.save(); g.beginPath(); g.rect(0, 0, W, sh); g.clip(); stage(sh); g.restore();
  strip(sh, H - sh);
}
function frame(now) {
  if (!seen) { last = 0; return; }
  requestAnimationFrame(frame);
  const dt = last ? Math.min(50, now - last) : 16;
  last = now;
  move(dt);
  draw();
}
new ResizeObserver(() => {
  dpr = Math.min(2, devicePixelRatio || 1);
  W = c.clientWidth; H = c.clientHeight;
  c.width = W * dpr; c.height = H * dpr;
  draw();
}).observe(c);
new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) requestAnimationFrame(frame); }).observe(c);
document.fonts.load('800 80px "Bricolage Grotesque"').then(draw);

const playBtn = root.querySelector('[data-a=play]'), soundBtn = root.querySelector('[data-a=sound]'), slowBtn = root.querySelector('[data-a=slow]');
const seek = (t) => { pos = clamp(t, 0, END); cursor = Math.max(-0.9, find(pos)); sung = find(pos); };
const play = (on) => { playing = on; playBtn.textContent = on ? 'Pause' : 'Play'; };
playBtn.addEventListener('click', () => play(!playing));
slowBtn.addEventListener('click', () => { rate = rate === 1 ? 0.25 : 1; slowBtn.setAttribute('aria-pressed', rate !== 1); });
soundBtn.addEventListener('click', () => {
  sound = !sound;
  ac ||= new AudioContext();
  ac.resume();
  if (sound) { seek(700); play(true); }
  soundBtn.setAttribute('aria-pressed', sound);
  soundBtn.textContent = sound ? 'Sound on' : 'Sound off';
});
let grab = null;
c.addEventListener('pointerdown', (e) => { grab = { x: e.clientX, pos }; held = true; c.setPointerCapture(e.pointerId); });
c.addEventListener('pointermove', (e) => { if (grab) { seek(grab.pos + ((e.clientX - grab.x) / W) * BEAT * 1.6); draw(); } });
const drop = () => { grab = null; held = false; };
c.addEventListener('pointerup', drop);
c.addEventListener('pointercancel', drop);
c.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { seek(pos + (e.key === 'ArrowLeft' ? -200 : 200)); draw(); e.preventDefault(); }
  if (e.key === ' ') { play(!playing); e.preventDefault(); }
});
new IntersectionObserver(([e]) => { if (!e.isIntersecting && sound) soundBtn.click(); }).observe(c);
