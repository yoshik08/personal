// The captcha reader of this project, run in the visitor's tab by a page of plain JavaScript and one tiny WebAssembly kernel: the same
// convolutions, the same two bidirectional LSTM layers and the same CTC decode as lib/erp/solve.ts and app.py. The weights
// are the repo's crnn.onnx cut to one byte each. This file is both the page's script and the worker that does the sums.
export const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';

/** weights.bin (gzipped or not) -> { name: { data: Float32Array, dims } } */
export async function unpack(buf) {
  let b = new Uint8Array(buf);
  if (b[0] === 0x1f && b[1] === 0x8b) b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const n = new DataView(b.buffer, b.byteOffset).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), at = b.byteOffset + 4 + n, T = {};
  for (const t of head) {
    const len = t.dims.reduce((a, d) => a * d, 1);
    if (!t.q) { T[t.name] = { dims: t.dims, data: new Float32Array(b.buffer.slice(at + t.at, at + t.at + len * 4)) }; continue; }
    const scale = new Float32Array(b.buffer.slice(at + t.at, at + t.at + t.q * 4)), int = new Int8Array(b.buffer, at + t.at + t.q * 4, len), data = new Float32Array(len), row = len / t.q;
    for (let r = 0; r < t.q; r++) for (let i = r * row; i < (r + 1) * row; i++) data[i] = int[i] * scale[r];
    T[t.name] = { dims: t.dims, data };
  }
  return T;
}

// The one heavy sum, a 3x3 convolution, as a kilobyte of WebAssembly: four pixels at a time into four output planes.
const WASM = 'AGFzbQEAAAABEAJgAX8AYAh/f39/f39/fwADAwIAAQUDAQABBxUDA21lbQIABGdyb3cAAARjb252AAEK8AgCBwAgAEAAGgvlCAIHfy17IAQgBUEAbGr9CQIAIQ8gBCAFQQBsav0JAgQhECAEIAVBAGxq/QkCCCERIAQgBUEAbGr9CQIMIRIgBCAFQQBsav0JAhAhEyAEIAVBAGxq/QkCFCEUIAQgBUEAbGr9CQIYIRUgBCAFQQBsav0JAhwhFiAEIAVBAGxq/QkCICEXIAQgBUEBbGr9CQIAIRggBCAFQQFsav0JAgQhGSAEIAVBAWxq/QkCCCEaIAQgBUEBbGr9CQIMIRsgBCAFQQFsav0JAhAhHCAEIAVBAWxq/QkCFCEdIAQgBUEBbGr9CQIYIR4gBCAFQQFsav0JAhwhHyAEIAVBAWxq/QkCICEgIAQgBUECbGr9CQIAISEgBCAFQQJsav0JAgQhIiAEIAVBAmxq/QkCCCEjIAQgBUECbGr9CQIMISQgBCAFQQJsav0JAhAhJSAEIAVBAmxq/QkCFCEmIAQgBUECbGr9CQIYIScgBCAFQQJsav0JAhwhKCAEIAVBAmxq/QkCICEpIAQgBUEDbGr9CQIAISogBCAFQQNsav0JAgQhKyAEIAVBA2xq/QkCCCEsIAQgBUEDbGr9CQIMIS0gBCAFQQNsav0JAhAhLiAEIAVBA2xq/QkCFCEvIAQgBUEDbGr9CQIYITAgBCAFQQNsav0JAhwhMSAEIAVBA2xq/QkCICEyIAAhCyALIAFqIQwgDCABaiENIA0gAWohDgNAIAIgCCADbGohCkEAIQkDQCAK/QAEACEzIAr9AAQEITQgCv0ABAghNSAKIANq/QAEACE2IAogA2r9AAQEITcgCiADav0ABAghOCAKIANBAXRq/QAEACE5IAogA0EBdGr9AAQEITogCiADQQF0av0ABAghOyALIAv9AAQAIA8gM/3mAf3kASAQIDT95gH95AEgESA1/eYB/eQBIBIgNv3mAf3kASATIDf95gH95AEgFCA4/eYB/eQBIBUgOf3mAf3kASAWIDr95gH95AEgFyA7/eYB/eQB/QsEACAMIAz9AAQAIBggM/3mAf3kASAZIDT95gH95AEgGiA1/eYB/eQBIBsgNv3mAf3kASAcIDf95gH95AEgHSA4/eYB/eQBIB4gOf3mAf3kASAfIDr95gH95AEgICA7/eYB/eQB/QsEACANIA39AAQAICEgM/3mAf3kASAiIDT95gH95AEgIyA1/eYB/eQBICQgNv3mAf3kASAlIDf95gH95AEgJiA4/eYB/eQBICcgOf3mAf3kASAoIDr95gH95AEgKSA7/eYB/eQB/QsEACAOIA79AAQAICogM/3mAf3kASArIDT95gH95AEgLCA1/eYB/eQBIC0gNv3mAf3kASAuIDf95gH95AEgLyA4/eYB/eQBIDAgOf3mAf3kASAxIDr95gH95AEgMiA7/eYB/eQB/QsEACALQRBqIQsgDEEQaiEMIA1BEGohDSAOQRBqIQ4gCkEQaiEKIAlBBGohCSAJIAdJDQALIAhBAWohCCAIIAZJDQALCw==';
let K = null;
async function kernel() {
  if (!K) K = (await WebAssembly.instantiate(Uint8Array.from(atob(WASM), (c) => c.charCodeAt(0)))).instance.exports;
}
/** 3x3 convolution with one pixel of padding. */
function conv3(x, ci, h, w, W, B, co) {
  const ws = (w + 3) & ~3, S = ws + 4, inPlane = S * (h + 2), outPlane = ws * h, outAt = inPlane * ci, wAt = outAt + outPlane * co, need = (wAt + W.length) * 4;
  if (K.mem.buffer.byteLength < need) K.grow(Math.ceil((need - K.mem.buffer.byteLength) / 65536));
  const M = new Float32Array(K.mem.buffer);
  M.fill(0, 0, wAt);
  M.set(W, wAt);
  for (let i = 0; i < ci; i++) for (let y = 0; y < h; y++) M.set(x.subarray((i * h + y) * w, (i * h + y + 1) * w), i * inPlane + (y + 1) * S + 1);
  for (let o = 0; o < co; o += 4) for (let i = 0; i < ci; i++) K.conv((outAt + o * outPlane) * 4, outPlane * 4, i * inPlane * 4, S * 4, (wAt + (o * ci + i) * 9) * 4, ci * 9 * 4, h, ws);
  const out = new Float32Array(co * h * w);
  for (let o = 0; o < co; o++) for (let y = 0; y < h; y++) { const from = outAt + o * outPlane + y * ws; for (let k = 0; k < w; k++) out[(o * h + y) * w + k] = M[from + k] + B[o]; }
  return out;
}
function conv1(x, ci, n, W, B, co) {
  const out = new Float32Array(co * n);
  for (let o = 0; o < co; o++) {
    for (let j = 0; j < n; j++) out[o * n + j] = B[o];
    for (let i = 0; i < ci; i++) { const k = W[o * ci + i], a = i * n, b = o * n; for (let j = 0; j < n; j++) out[b + j] += k * x[a + j]; }
  }
  return out;
}
const relu = (x) => { for (let i = 0; i < x.length; i++) if (x[i] < 0) x[i] = 0; return x; };
function pool(x, c, h, w, pw) {
  const H = h >> 1, W = (w / pw) | 0, out = new Float32Array(c * H * W);
  for (let i = 0; i < c; i++) for (let y = 0; y < H; y++) for (let k = 0; k < W; k++) {
    let m = -Infinity; for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < pw; dx++) { const v = x[(i * h + y * 2 + dy) * w + k * pw + dx]; if (v > m) m = v; }
    out[(i * H + y) * W + k] = m;
  }
  return out;
}

/** One bidirectional LSTM layer: seq of T vectors of size I -> T vectors of size 2 * 128. Gate order as ONNX: input, output, forget, cell. */
function lstm(seq, T, I, W, R, B) {
  const H = 128, out = new Float32Array(T * H * 2), g = new Float32Array(4 * H), sig = (v) => 1 / (1 + Math.exp(-v));
  for (let dir = 0; dir < 2; dir++) {
    const h = new Float32Array(H), c = new Float32Array(H), w0 = dir * 4 * H * I, r0 = dir * 4 * H * H, b0 = dir * 8 * H;
    for (let s = 0; s < T; s++) {
      const t = dir ? T - 1 - s : s;
      for (let n = 0; n < 4 * H; n++) {
        let v = B[b0 + n] + B[b0 + 4 * H + n];
        for (let i = 0, a = w0 + n * I, x = t * I; i < I; i++) v += W[a + i] * seq[x + i];
        for (let i = 0, a = r0 + n * H; i < H; i++) v += R[a + i] * h[i];
        g[n] = v;
      }
      for (let n = 0; n < H; n++) {
        c[n] = sig(g[2 * H + n]) * c[n] + sig(g[n]) * Math.tanh(g[3 * H + n]);
        h[n] = sig(g[H + n]) * Math.tanh(c[n]);
        out[t * H * 2 + dir * H + n] = h[n];
      }
    }
  }
  return out;
}

/** How strongly each place of a stack of planes is lit, 0 to 1, for the pictures of what the network sees. */
function glow(x, c, h, w) {
  const m = new Float32Array(h * w); let top = 0;
  for (let i = 0; i < c; i++) for (let j = 0; j < h * w; j++) m[j] += x[i * h * w + j];
  for (const v of m) if (v > top) top = v;
  return { h, w, c, data: Array.from(m, (v) => v / (top || 1)) };
}

/** alpha: Float32Array of 50 x 120. Returns 30 columns of 27 probabilities and the word. seen(stage, picture) is told along the way. */
export async function read(T, alpha, seen = () => {}) {
  const t = (n) => T[n].data;
  await kernel();
  let h = 50, w = 120, x = relu(conv3(alpha, 1, h, w, t('w0'), t('b0'), 32));
  seen(0, glow(x, 32, h, w));
  const block = (first, ci, co, short) => {
    const s = short ? conv1(x, ci, h * w, t('w' + first), t('b' + first), co) : x, k = short ? first + 1 : first;
    const y = conv3(relu(conv3(x, ci, h, w, t('w' + k), t('b' + k), co)), co, h, w, t('w' + (k + 1)), t('b' + (k + 1)), co);
    for (let i = 0; i < y.length; i++) y[i] += s[i];
    x = relu(y);
  };
  const down = (c, pw) => { x = pool(x, c, h, w, pw); h >>= 1; w = (w / pw) | 0; };
  block(1, 32, 64, true); down(64, 2); seen(1, glow(x, 64, h, w));
  block(4, 64, 128, true); down(128, 2); seen(2, glow(x, 128, h, w));
  block(7, 128, 256, true); down(256, 1); seen(3, glow(x, 256, h, w));
  block(10, 256, 256, false); down(256, 1); seen(4, glow(x, 256, h, w));
  // the last convolution is three rows high and leaves one row: thirty columns of 256 numbers
  const K = t('w12'), Bk = t('b12'), seq = new Float32Array(w * 256);
  for (let o = 0; o < 256; o++) for (let k = 0; k < w; k++) { let v = Bk[o]; for (let i = 0; i < 256; i++) for (let y = 0; y < 3; y++) v += K[(o * 256 + i) * 3 + y] * x[(i * h + y) * w + k]; seq[k * 256 + o] = v > 0 ? v : 0; }
  const a = lstm(seq, w, 256, t('W0'), t('R0'), t('B0')), b = lstm(a, w, 256, t('W1'), t('R1'), t('B1'));
  seen(5, null);
  const probs = [], F = t('fc'), Fb = t('fcb'); let word = '', last = -1;
  for (let s = 0; s < w; s++) {
    const l = new Array(27);
    for (let o = 0; o < 27; o++) { let v = Fb[o]; for (let i = 0; i < 256; i++) v += F[o * 256 + i] * b[s * 256 + i]; l[o] = v; }
    let best = 0; for (let o = 1; o < 27; o++) if (l[o] > l[best]) best = o;
    const max = l[best]; let sum = 0; for (let o = 0; o < 27; o++) sum += l[o] = Math.exp(l[o] - max);
    probs.push(l.map((v) => v / sum));
    if (best !== last && best) word += ALPHABET[best - 1];
    last = best;
  }
  return { probs, word };
}

// ---------- the worker: does the sums away from the page ----------
if (typeof document === 'undefined' && typeof self !== 'undefined' && typeof self.postMessage === 'function') {
  let T = null;
  // the weights come once, in pieces, so the page can say how far they are
  const load = async (url) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error('weights ' + res.status);
    const total = +res.headers.get('content-length') || 0, parts = [], reader = res.body.getReader();
    for (let got = 0;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; self.postMessage({ got, total }); }
    return unpack(await new Blob(parts).arrayBuffer());
  };
  self.onmessage = async ({ data }) => {
    try {
      T ||= await load(data.weights);
      const t0 = performance.now(), r = await read(T, data.alpha, (stage, pic) => self.postMessage({ id: data.id, stage, pic }));
      self.postMessage({ id: data.id, ...r, ms: performance.now() - t0 });
    } catch (e) { self.postMessage({ id: data.id, error: String(e) }); }
  };
}

// ---------- the page ----------
if (typeof document !== 'undefined' && document.querySelector('.cs')) {
  const root = document.querySelector('.cs'), pad = root.querySelector('.cs-pad'), g = pad.getContext('2d', { willReadFrequently: true });
  const cols = root.querySelector('.cs-cols'), word = root.querySelector('.cs-word'), say = root.querySelector('.cs-say'), pics = [...root.querySelectorAll('.cs-stage')];
  const mark = root.querySelector('.cs-mark');
  const small = document.createElement('canvas'); small.width = 120; small.height = 50;
  const sg = small.getContext('2d', { willReadFrequently: true });
  const bar = root.querySelector('.cs-bar i');
  let ready = false, started = false, worker = null, id = 0, busy = false, again = false, img = null, tool = 'erase', drawing = null;
  cols.innerHTML = Array.from({ length: 30 }, () => '<li><i></i><b>·</b></li>').join('');
  const run = () => {
    if (busy) { again = true; return; }
    if (!worker) {
      worker = new Worker(import.meta.url, { type: 'module' });
      worker.onmessage = ({ data }) => {
        if (data.error) { busy = false; worker.terminate(); worker = null; root.classList.remove('busy', 'loading'); say.textContent = 'The network did not load. Touch the picture to try again.'; return; }
        if (data.got) {
          const all = Math.max(data.total || 2.66e6, data.got), mb = (n) => (n / 1048576).toFixed(1);
          root.classList.add('loading'); bar.style.width = `${(data.got / all) * 100}%`;
          say.textContent = data.got < all ? `Loading the network, ${mb(data.got)} of ${mb(all)} MB` : 'Reading';
          return;
        }
        if (data.pic) return paint(data.stage, data.pic);
        if (data.probs) done(data);
      };
    }
    busy = true; root.classList.add('busy'); say.textContent = ready ? 'Reading' : 'Loading the network';
    sg.clearRect(0, 0, 120, 50); sg.drawImage(pad, 0, 0, 120, 50);
    const px = sg.getImageData(0, 0, 120, 50).data, alpha = new Float32Array(6000);
    for (let i = 0; i < 6000; i++) alpha[i] = px[i * 4 + 3] / 255;
    worker.postMessage({ id: ++id, alpha, weights: '/assets/work/captcha-solver/weights.bin' });
  };
  const paint = (stage, pic) => {
    const c = pics[stage]; if (!c) return;
    c.width = pic.w; c.height = pic.h;
    const d = new ImageData(pic.w, pic.h);
    pic.data.forEach((v, i) => d.data.set([240 * v, 156 * v, 255 * v, 255], i * 4));
    c.getContext('2d').putImageData(d, 0, 0);
  };
  const done = ({ probs, word: w, ms }) => {
    busy = false; ready = true; root.classList.remove('busy', 'loading');
    let last = -1;
    [...cols.children].forEach((li, s) => {
      const p = probs[s], best = p.indexOf(Math.max(...p)), kept = best !== last && best !== 0; last = best;
      li.className = kept ? 'kept' : best ? 'same' : 'blank';
      li.firstChild.style.height = `${Math.round(p[best] * 100)}%`;
      li.lastChild.textContent = best ? ALPHABET[best - 1] : '·';
      li.title = `column ${s + 1}: ${best ? ALPHABET[best - 1] : 'blank'} ${Math.round(p[best] * 100)}%`;
    });
    word.textContent = w || '(nothing)';
    say.textContent = `${(ms / 1000).toFixed(1)} s, in your tab`;
    if (again) { again = false; run(); }
  };
  const load = (name) => {
    const i = new Image();
    i.onload = () => { img = i; reset(); };
    i.src = `/assets/work/captcha-solver/${name}.png`;
    root.querySelectorAll('[data-s]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.s === name)));
  };
  const reset = () => { g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, pad.width, pad.height); g.drawImage(img, 0, 0, pad.width, pad.height); run(); };
  const at = (e) => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) * pad.width / r.width, (e.clientY - r.top) * pad.height / r.height]; };
  const stroke = (a, b) => {
    g.globalCompositeOperation = tool === 'erase' ? 'destination-out' : 'source-over';
    g.strokeStyle = '#ef476f'; g.lineWidth = tool === 'erase' ? 46 : 26; g.lineCap = 'round';
    g.beginPath(); g.moveTo(...a); g.lineTo(b[0] + 0.1, b[1]); g.stroke();
  };
  // arrows move a brush over the picture, space or enter dabs with it
  const key = [600, 250];
  pad.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] }[e.key];
    if (step) {
      e.preventDefault();
      const from = [...key];
      key[0] = Math.max(0, Math.min(1200, key[0] + step[0])); key[1] = Math.max(0, Math.min(500, key[1] + step[1]));
      if (e.shiftKey) { stroke(from, key); run(); }
      mark.style.left = `${key[0] / 12}%`; mark.style.top = `${key[1] / 5}%`; mark.hidden = false;
    } else if ((e.key === ' ' || e.key === 'Enter') && img) { e.preventDefault(); mark.hidden = false; stroke([key[0], key[1] - 30], [key[0], key[1] + 30]); run(); }
  });
  pad.addEventListener('blur', () => { mark.hidden = true; });
  pad.addEventListener('pointerdown', (e) => { if (!img) return start(); if (!worker) run(); pad.setPointerCapture(e.pointerId); drawing = at(e); stroke(drawing, drawing); });
  pad.addEventListener('pointermove', (e) => { if (!drawing) return; const p = at(e); stroke(drawing, p); drawing = p; });
  for (const ev of ['pointerup', 'pointercancel']) pad.addEventListener(ev, () => { if (drawing) { drawing = null; run(); } });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.s) load(b.dataset.s);
    else if (b.dataset.tool) { tool = b.dataset.tool; root.querySelectorAll('[data-tool]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }
    else if (b.dataset.act === 'scratch') { let x = 120; for (let k = 0; k < 2; k++) { const y = 100 + Math.random() * 300, p = [x, y]; x += 300; stroke(p, [x, 500 - y]); } run(); }
    else if (b.dataset.act === 'reset') reset();
  });
  // nothing heavy is fetched until the demo is nearly in sight, or somebody reaches for it
  const start = () => { if (!started) { started = true; seen.disconnect(); load('camago'); } };
  const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) start(); }, { rootMargin: '80px' });
  seen.observe(root);
  for (const ev of ['pointerdown', 'focusin']) root.addEventListener(ev, start);
}
