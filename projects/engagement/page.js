// The CART split search and bootstrap forest from engagement/script.js, on two features.
const root = document.querySelector('.eg');
if (root) {
  const cv = root.querySelector('canvas'), g = cv.getContext('2d'), out = root.querySelector('.eg-s');
  const W = cv.width, H = cv.height, COL = ['#ff6b8a', '#ffc94d', '#2fd6c3'], RGB = [[255, 107, 138], [255, 201, 77], [47, 214, 195]], N = 40, GW = 120, GH = 76;
  let pts = [], trees = [], shown = 0, k = 0, timer = 0, cur = [0.5, 0.5], keys = false;
  const small = document.createElement('canvas'); small.width = GW; small.height = GH;
  const sg = small.getContext('2d');
  const gini = (c, n) => n ? 1 - c.reduce((s, v) => s + (v / n) ** 2, 0) : 0;
  function build(idx, depth) {
    const counts = [0, 0, 0]; for (const i of idx) counts[pts[i].k]++;
    const total = idx.length, best = counts.indexOf(Math.max(...counts));
    if (depth >= 12 || total < 2 || counts[best] === total) return { v: best };
    const f = Math.random() < 0.5 ? 0 : 1, parent = gini(counts, total);
    let gain = 1e-9, bf = -1, bt = 0;
    for (const a of [f, 1 - f]) {
      const s = idx.slice().sort((p, q) => pts[p].x[a] - pts[q].x[a]);
      const L = [0, 0, 0], R = counts.slice();
      for (let i = 0; i < s.length - 1; i++) {
        L[pts[s[i]].k]++; R[pts[s[i]].k]--;
        const n = i + 1, va = pts[s[i]].x[a], vb = pts[s[i + 1]].x[a];
        if (va === vb) continue;
        const d = parent - n / total * gini(L, n) - (total - n) / total * gini(R, total - n);
        if (d > gain) { gain = d; bf = a; bt = (va + vb) / 2; }
      }
      if (bf >= 0) break; // one random feature per node, the other only if it cannot split
    }
    if (bf < 0) return { v: best };
    return { f: bf, t: bt, l: build(idx.filter(i => pts[i].x[bf] <= bt), depth + 1), r: build(idx.filter(i => pts[i].x[bf] > bt), depth + 1) };
  }
  const predict = (n, x) => { while (n.v === undefined) n = x[n.f] <= n.t ? n.l : n.r; return n.v; };
  let votes;
  function add(t) {
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) votes[(y * GW + x) * 3 + predict(t, [(x + 0.5) / GW, (y + 0.5) / GH])]++;
  }
  function paint() {
    const img = sg.createImageData(GW, GH);
    for (let i = 0; i < GW * GH; i++) {
      const c = [0, 0, 0];
      if (shown) for (let j = 0; j < 3; j++) { const w = (votes[i * 3 + j] / shown) ** 2; for (let m = 0; m < 3; m++) c[m] += RGB[j][m] * w * 0.5; }
      img.data.set([c[0], c[1], c[2], 255], i * 4);
    }
    sg.putImageData(img, 0, 0);
    g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, W, H);
    for (const p of pts) { g.beginPath(); g.arc(p.x[0] * W, p.x[1] * H, 13, 0, 7); g.fillStyle = COL[p.k]; g.fill(); g.lineWidth = 4; g.strokeStyle = '#000'; g.stroke(); }
    if (keys) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(cur[0] * W - 18, cur[1] * H - 18, 36, 36); }
    const right = shown ? pts.filter(p => { const v = [0, 0, 0]; for (let t = 0; t < shown; t++) v[predict(trees[t], p.x)]++; return v.indexOf(Math.max(...v)) === p.k; }).length : 0;
    out.textContent = shown ? `${shown} ${shown === 1 ? 'tree' : 'trees'} · ${right} of ${pts.length} points on their own colour` : 'No points yet.';
  }
  function grow(n = N) {
    clearInterval(timer); trees = []; shown = 0; votes = new Uint16Array(GW * GH * 3);
    if (!pts.length) return paint();
    const step = () => {
      const t = build(pts.map(() => Math.random() * pts.length | 0), 0);
      trees.push(t); add(t); shown++; paint();
      if (shown >= n) clearInterval(timer);
    };
    step(); if (n > 1) timer = setInterval(step, 70);
  }
  function seed() {
    const at = [[0.24, 0.7], [0.5, 0.28], [0.76, 0.66]];
    pts = []; for (let c = 0; c < 3; c++) for (let i = 0; i < 14; i++) pts.push({ k: c, x: at[c].map(v => Math.min(0.97, Math.max(0.03, v + (Math.random() + Math.random() - 1) * 0.3))) });
  }
  const put = x => { pts.push({ k, x }); if (pts.length > 250) pts.shift(); grow(); };
  cv.addEventListener('click', e => { const r = cv.getBoundingClientRect(); keys = false; put([(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]); });
  cv.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (d) { keys = true; cur = cur.map((v, i) => Math.min(1, Math.max(0, v + d[i] * 0.04))); paint(); }
    else if (e.key === 'Enter' || e.key === ' ') { keys = true; put(cur.slice()); }
    else return;
    e.preventDefault();
  });
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k) { k = +b.dataset.k; root.querySelectorAll('.eg-k').forEach(x => x.setAttribute('aria-pressed', x === b)); }
    else if (b.dataset.a === 'clear') { pts = []; grow(); }
    else grow(b.dataset.a === 'one' ? 1 : N);
  });
  seed(); grow();
}
