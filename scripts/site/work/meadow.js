// The climate, river and path code of MEADOW (src/world/chunk.ts, noise.ts, biomes.ts, core/prng.ts),
// run here over a map. Same word, same numbers as ?seed=<word> in the game. Trees and buildings are left out.
const root = document.querySelector('.md'), $ = (s) => root.querySelector(s);
const cv = $('canvas'), ctx = cv.getContext('2d'), word = $('.md-word'), out = $('.md-read'), walk = $('.md-walk');

function hashSeed(input) {
  if (typeof input === 'number') return (input >>> 0) || 12345;
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) { h ^= input.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) || 12345;
}
const G = [1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1];
const F2 = 0.5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
function simplex(seed) {
  let s = hashSeed(seed);
  const next = () => { let t = (s += 0x6d2b79f5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const p = new Uint8Array(256), perm = new Uint8Array(512), mod = new Uint8Array(512);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) { const j = Math.floor((i + 1) * next()); const t = p[i]; p[i] = p[j]; p[j] = t; }
  for (let i = 0; i < 512; i++) { perm[i] = p[i & 255]; mod[i] = perm[i] % 12; }
  const corner = (g, x, y) => { let t = 0.5 - x * x - y * y; if (t <= 0) return 0; t *= t; return t * t * (G[g] * x + G[g + 1] * y); };
  const noise = (xin, yin) => {
    const k = (xin + yin) * F2, i = Math.floor(xin + k), j = Math.floor(yin + k), t = (i + j) * G2;
    const x = xin - (i - t), y = yin - (j - t), i1 = x > y ? 1 : 0, j1 = 1 - i1, ii = i & 255, jj = j & 255;
    return 70 * (corner(mod[ii + perm[jj]] * 3, x, y) + corner(mod[ii + i1 + perm[jj + j1]] * 3, x - i1 + G2, y - j1 + G2) + corner(mod[ii + 1 + perm[jj + 1]] * 3, x - 1 + 2 * G2, y - 1 + 2 * G2));
  };
  noise.fbm = (x, y, octaves) => { let total = 0, f = 1, a = 1, max = 0; for (let i = 0; i < octaves; i++) { total += noise(x * f, y * f) * a; max += a; f *= 2; a *= 0.5; } return total / max; };
  return noise;
}
// [name, ground colour], by the game's biome numbers
const B = { 0: ['Sunny Flower Meadow', '#4E8A42'], 1: ['Wildflower Fields', '#549646'], 2: ['Birch Woods', '#5A8E4C'], 3: ['Misty Pine Taiga', '#2D542E'], 4: ['Cherry Blossom Hills', '#F1948A'], 5: ['Sky-Island Cliffs', '#6E6B5E'], 6: ['Swamp and Mangrove', '#3E6338'], 7: ['River and Lake', '#3A8FD4'], 8: ['Coast and Beach', '#D4B886'], 9: ['Autumn Maple Woods'], 10: ['Misty Highlands'], 11: ['Snowy Peaks'], 12: ['Glowing Hollow'], 13: ['Old Growth Forest'], 14: ['Bamboo Grove'], 15: ['Mushroom Fields'], 16: ['Sunflower Plains'], 17: ['Savanna'], 18: ['Badlands Mesa'], 19: ['Desert Dunes'], 20: ['Oasis'], 21: ['Snowy Tundra'], 22: ['Frozen Lake'], 23: ['Ice Spikes'], 24: ['Volcanic Ash'], 25: ['Coral Shallows', '#3498DB'], 26: ['Deep Ocean', '#1A5276'] };
for (const [k, v] of Object.entries(JSON.parse(root.dataset.pal))) if (B[k]) B[k][1] = v;

function classify(el, m, t, er) {
  if (el < -0.35) { if (el < -0.7) return 26; if (t < 0.22) return 22; if (t > 0.68 && m > 0.62) return 25; return 7; }
  if (el < -0.15) { if (t < 0.25) return 21; if (t > 0.78 && m < 0.28) return 19; return 8; }
  if (el > 0.65) { if (t < 0.28) return er < 0.35 ? 23 : 11; if (t > 0.75 && m < 0.25) return 24; return 5; }
  if (el > 0.35) { if (t < 0.28) return 21; if (t > 0.72 && m < 0.3) return 18; if (m > 0.6) return 10; if (er < 0.35) return 5; }
  if (el < 0.05) { if (m > 0.68) return t > 0.78 ? 20 : 6; if (t < 0.25) return 21; }
  if (t > 0.68 && m < 0.38) { if (t > 0.8 && m < 0.22) return 19; return er < 0.38 ? 18 : 17; }
  if (t < 0.35) return m > 0.55 ? 3 : 21;
  if (m > 0.75 && t > 0.65 && er > 0.65) return 12;
  if (m > 0.72 && t > 0.6 && er > 0.62) return 15;
  if (m > 0.68 && t > 0.58) return 14;
  if (m > 0.62 && t > 0.52) return 13;
  if (m > 0.55) { if (t < 0.38) return 3; return t > 0.58 ? 4 : 9; }
  if (m > 0.48 && t > 0.54 && er > 0.58) return 16;
  if (m > 0.42 && t < 0.48) return 2;
  if (m > 0.45 && t > 0.5) return 1;
  return 0;
}
/** One tile of the world, by its column and row. */
function world(seedWord) {
  const seed = hashSeed(hashSeed(seedWord));
  const [elevN, moistN, tempN, eroN, warpN, pathN] = [0x1a2b3c, 0x4d5e6f, 0x7a8b9c, 0x9e8d7c, 0x3f2e1d, 0x5a6b7c].map((x) => simplex(seed ^ x));
  return (tx, ty) => {
    const x = tx * 24, y = ty * 24, spawn = tx >= 0 && tx < 32 && ty >= 0 && ty < 32;
    const px = x + warpN(x * 0.0012, y * 0.0012) * 80, py = y + warpN((x + 31.4) * 0.0012, (y + 17.8) * 0.0012) * 80;
    let el = elevN.fbm(px * 0.0007, py * 0.0007, 4);
    const m = moistN.fbm((px + 500) * 0.0007, (py + 500) * 0.0007, 3) * 0.5 + 0.5;
    const t = tempN.fbm((px + 1200) * 0.0007, (py + 1200) * 0.0007, 3) * 0.5 + 0.5;
    const er = eroN.fbm(px * 0.00105, py * 0.00105, 3) * 0.5 + 0.5;
    const rv = Math.abs(elevN(px * 0.0022, py * 0.0022));
    let river = rv < 0.042 + warpN(px * 0.008, py * 0.008) * 0.008 && el > -0.32;
    const d = Math.hypot(x - 384, y - 384);
    if (spawn) { if (d < 160) { const k = 1 - d / 160; el = el * (1 - k) + 0.28 * k; if (d < 90) river = false; } }
    else if (river) el = -0.42;
    const water = river || el < -0.35;
    let path = Math.abs(pathN(px * 0.0016, py * 0.0016)) < 0.024;
    if (spawn && x >= 360 && Math.abs(y - (384 + Math.sin((x - 384) * 0.025) * 16)) < 16) path = true;
    let b = river ? 7 : classify(el, m, t, er);
    if (d < 400 && spawn && !water) b = 0;
    return { b, el, m, t, water, path, river };
  };
}

const W = 240, H = 150, STEP = 3; // one dot of the map is 3 x 3 tiles
cv.width = W; cv.height = H;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const img = ctx.createImageData(W, H);
let at, cells, col, raf = 0, mark = [W / 2, H / 2];
const WORDS = ['dawn', 'lantern', 'moss', 'ember', 'harbour', 'juniper', 'thistle', 'willow', 'kestrel', 'amber', 'fjord', 'orchard', 'quartz', 'heron', 'bramble', 'tide'];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

function grow(seedWord) {
  cancelAnimationFrame(raf);
  at = world(seedWord); cells = new Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) cells[j * W + i] = at((i - W / 2) * STEP + 16, (j - H / 2) * STEP + 16);
  col = cells.map((c) => {
    const base = rgb(c.water ? (c.b === 7 ? B[7][1] : B[c.b][1]) : c.path ? '#A98F62' : B[c.b][1]);
    const shade = c.water ? 1 : 1 + Math.max(-0.16, Math.min(0.22, (c.el - 0.1) * 0.45));
    return base.map((v) => v * shade);
  });
  const far = Math.hypot(W / 2, H / 2), t0 = performance.now();
  const draw = (now) => {
    const r = still ? far + 1 : Math.min(far + 1, ((now - t0) / 900) * far);
    for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) {
      const in_ = Math.hypot(i - W / 2, j - H / 2) <= r;
      img.data.set(in_ ? [col[k][0], col[k][1], col[k][2], 255] : [0, 0, 0, 255], k * 4);
    }
    ctx.putImageData(img, 0, 0); ring();
    if (r <= far) raf = requestAnimationFrame(draw);
  };
  draw(t0 + (still ? 0 : 16));
  walk.href = `${root.dataset.game}?seed=${encodeURIComponent(seedWord)}`;
  read(mark[0], mark[1]);
}
function ring() {
  ctx.lineWidth = 1; ctx.strokeStyle = '#fff'; ctx.strokeRect(mark[0] - 2.5, mark[1] - 2.5, 6, 6);
  ctx.strokeStyle = '#000'; ctx.strokeRect(mark[0] - 3.5, mark[1] - 3.5, 8, 8);
}
function read(i, j) {
  mark = [i, j];
  const c = cells[j * W + i], tx = (i - W / 2) * STEP + 16, ty = (j - H / 2) * STEP + 16;
  $('.md-biome').textContent = c.water ? (c.river ? 'River' : B[c.b][0]) : c.path ? `Dirt path through ${B[c.b][0]}` : B[c.b][0];
  $('.md-h').textContent = c.el.toFixed(2); $('.md-m').textContent = Math.round(c.m * 100) + '%'; $('.md-t').textContent = Math.round(c.t * 100) + '%';
  walk.href = `${root.dataset.game}?seed=${encodeURIComponent(word.value.trim() || 'dawn-meadow')}&x=${tx * 24 + 12}&y=${ty * 24 + 12}&time=10`;
}
function redraw() {
  cancelAnimationFrame(raf);
  for (let k = 0; k < W * H; k++) img.data.set([col[k][0], col[k][1], col[k][2], 255], k * 4);
  ctx.putImageData(img, 0, 0); ring();
}
function point(e) {
  const r = cv.getBoundingClientRect();
  read(Math.max(0, Math.min(W - 1, Math.floor((e.clientX - r.left) / r.width * W))), Math.max(0, Math.min(H - 1, Math.floor((e.clientY - r.top) / r.height * H))));
  redraw();
}
cv.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') point(e); });
cv.addEventListener('click', point);
cv.addEventListener('keydown', (e) => {
  const d = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[e.key];
  if (!d) return; e.preventDefault();
  read(Math.max(0, Math.min(W - 1, mark[0] + d[0])), Math.max(0, Math.min(H - 1, mark[1] + d[1]))); redraw();
});
let wait = 0;
word.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(() => grow(word.value.trim() || 'dawn-meadow'), 250); });
$('.md-form').addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(wait); word.blur(); grow(word.value.trim() || 'dawn-meadow'); });
let n = 0;
$('.md-next').addEventListener('click', () => { word.value = WORDS[n++ % WORDS.length]; grow(word.value); });
// the map is made when it first comes into sight
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); grow(word.value); } }, { rootMargin: '100px' }).observe(cv);

// on the page's own frame: a way out of the running game
const frame = document.querySelector('.b-embed .frame');
if (frame) {
  const keep = [...frame.childNodes];
  new MutationObserver(() => {
    const i = frame.querySelector('iframe');
    if (!i || frame.querySelector('.md-out')) return;
    const x = Object.assign(document.createElement('button'), { className: 'btn md-out', type: 'button', textContent: 'Close the game' });
    x.addEventListener('click', () => { frame.textContent = ''; frame.append(...keep); keep.find((k) => k.classList?.contains('embed-go'))?.focus({ preventScroll: true }); });
    frame.append(x);
  }).observe(frame, { childList: true });
}
