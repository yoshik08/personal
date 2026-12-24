// Flick in the page. Matching, ranking, the calculator, the "what does Go do" rule and the spring are ports of
// Matcher.kt, Frecency.kt, Calc.kt, Actions.kt and Springs.kt. The apps and their launch history are made up.

// ---------- Matcher.kt ----------
const letter = /[\p{L}\p{Nd}]/u, lower = /\p{Ll}/u, upper = /\p{Lu}/u;
const normalize = (s) => s.normalize('NFD').replace(/\p{Mn}/gu, '').toLowerCase();
function matchKey(label) {
  let norm = '', initials = '', prev = ' ';
  const starts = [];
  for (const c of label) {
    const wordStart = letter.test(c) && (!letter.test(prev) || (lower.test(prev) && upper.test(c)));
    const at = norm.length;
    norm += normalize(c);
    if (wordStart && norm.length > at) { starts.push(at); initials += norm[at]; }
    prev = c;
  }
  return { norm, starts, initials };
}
const TIERS = ['', 'letters in order', 'initials', 'start of a word', 'prefix'];
function isSubsequence(q, s) { let j = 0; for (let i = 0; i < s.length; i++) if (s[i] === q[j] && ++j === q.length) return true; return false; }
function tier(q, k) {
  const n = k.norm;
  if (n.startsWith(q)) return 4;
  for (const i of k.starts) if (i > 0 && n.startsWith(q, i)) return 3;
  if (q.length >= 2 && k.initials.startsWith(q)) return 2;
  return isSubsequence(q, n) ? 1 : 0;
}
const byName = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
function rank(query, entries, score) {
  const q = normalize(query).trim();
  if (!q) return [];
  const hits = [];
  for (const e of entries) { const t = tier(q, e.key); if (t) hits.push({ e, tier: t, score: score(e) }); }
  return hits.sort((a, b) => b.tier - a.tier || b.score - a.score || byName(a.e.key.norm, b.e.key.norm));
}

// ---------- Frecency.kt ----------
const DAY = 864e5, HALF_LIFE = 7 * DAY;
const decayed = (score, at, now) => (now <= at ? score : score * 2 ** (-(now - at) / HALF_LIFE));

// ---------- Calc.kt ----------
function calc(raw) {
  const s = raw.trim();
  if (s.length < 3 || s.length > 120) return null;
  let digit = false, op = false;
  for (const c of s) {
    if (c >= '0' && c <= '9') digit = true;
    else if ('+-*/^%×÷−xX'.includes(c)) op = true;
    else if (!'., ()'.includes(c)) return null;
  }
  if (!digit || !op) return null;
  const v = parse(s);
  return v === null || !Number.isFinite(v) ? null : format(v);
}
function format(v) {
  if (v === 0) return '0';
  const [m, e] = v.toExponential(11).split('e'), exp = +e, digits = m.replace(/\.?0+$/, '');
  if (exp < -6 || exp > 14) return `${digits}e${exp}`;
  const out = v.toPrecision(12);
  if (out.includes('e')) return String(Number(out));
  return out.includes('.') ? out.replace(/\.?0+$/, '') : out;
}
function parse(s) {
  let i = 0, depth = 0;
  const peek = () => { while (s[i] === ' ') i++; return i < s.length ? s[i] : '\0'; };
  const chain = (next, ops) => () => {
    let v = next();
    while (v !== null) {
      const f = ops[peek()];
      if (!f) return v;
      i++;
      const r = next();
      v = r === null ? null : f(v, r);
    }
    return null;
  };
  const atom = () => {
    if (peek() === '(') { i++; const v = expr(); if (v === null || peek() !== ')') return null; i++; return v; }
    const start = i;
    let dot = false;
    const d = (c) => c >= '0' && c <= '9';
    while (i < s.length) {
      if (d(s[i])) i++;
      else if (s[i] === '.' && !dot) { dot = true; i++; }
      else if (s[i] === ',' && i + 1 < s.length && d(s[i + 1])) i++;
      else break;
    }
    if (i === start) return null;
    const v = Number(s.slice(start, i).replace(/,/g, ''));
    return Number.isNaN(v) ? null : v;
  };
  const postfix = () => { let v = atom(); if (v === null) return null; while (peek() === '%') { i++; v /= 100; } return v; };
  const power = () => { const b = postfix(); if (b === null || peek() !== '^') return b; i++; const e = unary(); return e === null ? null : b ** e; };
  const unary = () => {
    if (++depth > 32) { depth--; return null; }
    const c = peek();
    let v;
    if (c === '-' || c === '−') { i++; v = unary(); v = v === null ? null : -v; } else if (c === '+') { i++; v = unary(); } else v = power();
    depth--;
    return v;
  };
  const times = (a, b) => a * b, over = (a, b) => a / b, plus = (a, b) => a + b, minus = (a, b) => a - b;
  const term = chain(unary, { '*': times, '×': times, x: times, X: times, '/': over, '÷': over });
  const expr = chain(term, { '+': plus, '-': minus, '−': minus });
  const v = expr();
  return v !== null && peek() === '\0' && i >= s.length ? v : null;
}

// ---------- Actions.kt ----------
const choose = (c, topApp, ai) => (c !== null ? { calc: c } : topApp ? { app: topApp } : { ask: ai });

// ---------- Springs.kt ----------
const spring = (t, d) => { if (t <= 0) return 0; const wt = (2 * Math.PI / d) * t; return 1 - (1 + wt) * Math.exp(-wt); };

// ---------- made-up phone ----------
const NOW = Date.now();
const COLORS = ['#ff6b5e', '#ffb01f', '#36c275', '#2f9df4', '#8b6cff', '#ff5fa8', '#12b5b0', '#5a6270'];
// name, launches, days since the last one
const NAMES = [['Camera', 9, 0.2], ['Messages', 14, 0.05], ['Grand Metro', 5, 1], ['Music', 8, 0.5], ['Maps', 4, 2], ['Calendar', 3, 1], ['Notes', 6, 3], ['PocketBank', 2, 4],
  ['Mail', 1, 6], ['Browser', 0], ['Calculator', 0], ['Clock', 0], ['Contacts', 0], ['Files', 0], ['Gallery', 0], ['Phone', 0], ['Settings', 0], ['Weather', 0], ['Wallet', 0],
  ['Podcasts', 0], ['Recorder', 0], ['Translate', 0], ['Café Finder', 0], ['Metro Map', 0], ['Deep Focus', 0], ['Step Counter', 0], ['Tide Tables', 0], ['Kitchen Timer', 0],
  ['Boarding Pass', 0], ['Plant Diary', 0], ['Bus Times', 0], ['Night Radio', 0], ['Paper Trail', 0], ['Magnifier', 0], ['Compass', 0], ['Torch', 0]];
let color = 0;
const app = (name, n = 0, days = 0) => ({ name, key: matchKey(name), color: COLORS[color++ % COLORS.length], score: n, at: NOW - days * DAY });
const base = NAMES.map((x) => app(...x));
// SearchIndex.synthetic: what the benchmarks pad the index with
const WORDS = ['Alpha', 'Bravo', 'Cargo', 'Delta', 'Echo', 'Forma', 'Grid', 'Halo', 'Index', 'Jolt', 'Kilo', 'Lumen', 'Mango', 'Nova', 'Orbit'];
const extra = Array.from({ length: 300 - base.length }, (_, i) => app(`${WORDS[i % 15]} ${WORDS[Math.floor(i / 15) % 15]} ${i}`));
let apps = base;
const value = (e) => decayed(e.score, e.at, Date.now());
const AI = [['ChatGPT', '#0b0b0c', '✳'], ['Claude', '#d97757', '✴'], ['Gemini', '#3d6ff5', '✦'], ['Muse', '#111', '◯']];

// ---------- the page ----------
const root = document.querySelector('.fk');
const $ = (s) => root.querySelector(s);
const screen = $('.fk-screen'), sheet = $('.fk-sheet'), dim = $('.fk-dim'), card = $('.fk-card'), aiBar = $('.fk-ai'), input = $('.fk-in'), keys = $('.fk-keys'), why = $('.fk-why'), stat = $('.fk-ms'), note = $('.fk-note'), win = $('.fk-win'), live = $('.fk-live');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const touch = matchMedia('(pointer: coarse)').matches;
if (touch) { input.readOnly = true; input.inputMode = 'none'; }
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const icon = (a) => { const i = el('span', 'fk-ic', a.glyph || [...a.name][0]); i.style.background = a.color; return i; };
let open = false, primary = null, raf = 0;

function pose(p, drop = 0) {
  sheet.style.opacity = 0.6 + 0.4 * p;
  sheet.style.transform = `translateY(${(1 - p) * 16 + drop}px) scale(${0.97 + 0.03 * p})`;
  dim.style.opacity = p;
}
function show() {
  if (open) return;
  open = true; input.value = ''; render();
  screen.classList.add('open');
  cancelAnimationFrame(raf);
  if (still.matches) pose(1); else {
    let t0;
    const step = (t) => { t0 ??= t - 1000 / 120; const p = spring((t - t0) / 1000, 0.24); pose(p >= 0.999 ? 1 : p); if (p < 0.999) raf = requestAnimationFrame(step); };
    pose(0); raf = requestAnimationFrame(step);
  }
  input.focus({ preventScroll: true });
  live.textContent = 'Flick is open';
}
function close() {
  if (!open) return;
  open = false; cancelAnimationFrame(raf); screen.classList.remove('open'); input.blur(); input.value = ''; drawWhy('', []);
  live.textContent = 'Flick is closed';
}
function launch(a, from) {
  a.score = value(a) + 1; a.at = Date.now();
  const s = screen.getBoundingClientRect(), r = (from || screen).getBoundingClientRect();
  close();
  win.replaceChildren(icon(a), el('b', '', a.name), el('small', '', 'opened. Flick is gone.'));
  win.style.setProperty('--ox', `${r.left + r.width / 2 - s.left}px`); win.style.setProperty('--oy', `${r.top + r.height / 2 - s.top}px`);
  win.classList.remove('on'); void win.offsetWidth; win.classList.add('on');
  clearTimeout(win.t); win.t = setTimeout(() => win.classList.remove('on'), 1500);
  live.textContent = `${a.name} opened`;
}
function toast(text) { close(); note.textContent = text; note.classList.add('on'); clearTimeout(note.t); note.t = setTimeout(() => note.classList.remove('on'), 2200); live.textContent = text; }

function row(a, sub, top, act, cls = '') {
  const b = el('button', 'fk-row ' + cls + (top ? ' top' : '')); b.type = 'button';
  const t = el('span', 'fk-rt'); t.append(el('b', '', a.name), ...(sub ? [el('small', '', sub)] : []));
  b.append(icon(a), t); b.addEventListener('click', () => act(b.firstChild)); return b;
}

function render() {
  const q = input.value;
  card.replaceChildren();
  aiBar.hidden = !q.trim();
  if (!q.trim()) {
    const grid = el('div', 'fk-grid');
    for (const a of [...apps].sort((x, y) => value(y) - value(x) || byName(x.key.norm, y.key.norm)).slice(0, 8)) {
      const b = el('button'); b.type = 'button'; b.append(icon(a), el('span', '', a.name)); b.addEventListener('click', () => launch(a, b.firstChild)); grid.append(b);
    }
    card.append(grid); primary = null; drawWhy('', []); stat.textContent = ''; return;
  }
  // Time the real work. The clock of a browser is coarse, so it is run 200 times and divided.
  let hits, answer;
  const t0 = performance.now();
  for (let i = 0; i < 200; i++) { hits = rank(q, apps, value); answer = calc(q); }
  const ms = (performance.now() - t0) / 200;
  stat.textContent = `${apps.length} apps searched in ${ms < 0.01 ? '<0.01' : ms.toFixed(2)} ms`;
  const shown = hits.slice(0, 6);
  primary = choose(answer, shown[0]?.e, AI[0][0]);
  // best match nearest the field
  for (let i = shown.length - 1; i >= 0; i--) card.append(row(shown[i].e, '', primary.app === shown[i].e, (from) => launch(shown[i].e, from)));
  if (primary.calc !== undefined) card.append(row({ name: primary.calc, glyph: '=', color: '#2a2c33' }, 'Tap to copy', true, copy, 'fk-calc'));
  if (primary.ask) card.append(row({ name: `Ask ${primary.ask}`, glyph: AI[0][2], color: AI[0][1] }, `“${q.trim()}”`, true, () => toast(`Sent to ${primary.ask}. Not really: this is a picture of a phone.`)));
  card.scrollTop = card.scrollHeight;
  drawWhy(q, hits);
}
function copy() { const v = primary?.calc; if (v === undefined) return; navigator.clipboard?.writeText(v).catch(() => {}); toast(`${v} copied`); }
function go() { if (!primary) return; if (primary.calc !== undefined) copy(); else if (primary.app) launch(primary.app, card.querySelector('.top .fk-ic')); else toast(`Sent to ${primary.ask}. Not really: this is a picture of a phone.`); }

function drawWhy(q, hits) {
  why.replaceChildren();
  if (!q) { why.append(el('li', 'none', 'Type, and the reason for each place in the list shows up here.')); return; }
  if (!hits.length) { why.append(el('li', 'none', calc(q) !== null ? 'A sum. No app has to match.' : 'Nothing matches, so Go asks an AI app.')); return; }
  const n = normalize(q).trim();
  for (const h of hits.slice(0, 6)) {
    const li = el('li'), name = el('b'), k = h.e.key, marks = new Set();
    // which letters of the name the query landed on
    if (h.tier >= 3) { const at = h.tier === 4 ? 0 : k.starts.find((i) => i > 0 && k.norm.startsWith(n, i)); for (let i = 0; i < n.length; i++) marks.add(at + i); }
    else if (h.tier === 2) k.starts.slice(0, n.length).forEach((i) => marks.add(i));
    else for (let i = 0, j = 0; i < k.norm.length && j < n.length; i++) if (k.norm[i] === n[j]) { marks.add(i); j++; }
    [...h.e.name].forEach((c, i) => name.append(marks.has(i) ? el('u', '', c) : c));
    li.append(name, el('span', '', TIERS[h.tier]), el('em', '', h.score < 0.05 ? 'never opened' : `use ${h.score.toFixed(1)}`));
    why.append(li);
  }
  if (hits.length > 6) why.append(el('li', 'none', `and ${hits.length - 6} more below the cut`));
}

// ---------- drawn keyboard ----------
let digits = false;
function drawKeys() {
  keys.replaceChildren();
  const rows = digits ? [[...'1234567890'], [...'+-*/^%()'], ['abc', '.', 'x', ',', '⌫']] : [[...'qwertyuiop'], [...'asdfghjkl'], ['?123', ...'zxcvbnm', '⌫']];
  rows.push([' ', 'Go']);
  for (const r of rows) {
    const line = el('div');
    for (const k of r) {
      const b = el('button', k.length > 1 ? 'wide' : k === ' ' ? 'space' : '', k); b.type = 'button'; b.tabIndex = -1;
      if (k === ' ') b.setAttribute('aria-label', 'space'); if (k === '⌫') b.setAttribute('aria-label', 'delete');
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); press(k); });
      line.append(b);
    }
    keys.append(line);
  }
}
function press(k) {
  if (k === '?123' || k === 'abc') { digits = !digits; drawKeys(); return; }
  if (k === 'Go') { go(); return; }
  if (k === '⌫') input.value = input.value.slice(0, -1); else if (input.value.length < 40) input.value += k;
  render();
}
drawKeys();

// ---------- hands ----------
input.addEventListener('input', render);
input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { e.preventDefault(); close(); $('.fk-open').focus({ preventScroll: true }); } });
$('.fk-open').addEventListener('click', show);
dim.addEventListener('pointerdown', close);
for (const c of root.querySelectorAll('.fk-corner')) {
  let from = null;
  c.addEventListener('pointerdown', (e) => { from = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); e.preventDefault(); });
  c.addEventListener('pointermove', (e) => {
    if (!from) return;
    const dx = (e.clientX - from[0]) * (c.dataset.side === 'l' ? 1 : -1), dy = from[1] - e.clientY;
    if (dx > 24 && dy > 24) { from = null; show(); }
  });
  c.addEventListener('pointerup', () => { from = null; });
  c.addEventListener('pointercancel', () => { from = null; });
  c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); } });
}
// pull the panel down to close it (72 px, as in the app)
let pull = null;
sheet.addEventListener('pointerdown', (e) => { if (!e.target.closest('button,input,.fk-keys')) { pull = e.clientY; sheet.setPointerCapture(e.pointerId); } });
sheet.addEventListener('pointermove', (e) => { if (pull !== null) pose(1, Math.max(0, e.clientY - pull)); });
sheet.addEventListener('pointerup', (e) => { if (pull === null) return; const far = e.clientY - pull > 72; pull = null; if (far) close(); else pose(1); });
$('.fk-pad').addEventListener('change', (e) => { apps = e.target.checked ? base.concat(extra) : base; if (open) render(); });
const bar = el('div', 'fk-aib'); bar.append(el('span', '', '✦ Ask AI'));
for (const [name, col, g] of AI) { const b = el('button'); b.type = 'button'; b.setAttribute('aria-label', 'Ask ' + name); b.append(icon({ name, color: col, glyph: g })); b.addEventListener('click', () => toast(`Sent to ${name}. Not really: this is a picture of a phone.`)); bar.append(b); }
aiBar.append(bar);
drawWhy('', []);
// open by itself once, the first time it is seen, so that nobody faces a dead phone
const seen = new IntersectionObserver(([e]) => {
  if (!e.isIntersecting) return;
  seen.disconnect();
  setTimeout(() => { if (open) return; const y = scrollY; show(); input.blur(); scrollTo(0, y); }, 500);
}, { threshold: 0.7 });
seen.observe(screen);
