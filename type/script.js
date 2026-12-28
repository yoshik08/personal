// Fifteen seconds against yoshik's best run. The words stand in lines that are always full: the letter you are on is wide, the others make
// room (the width table and the fitting are the ones of the whole site, /js/type.js). His ghost runs through the text at the speed on the board.
import { Living, metrics, MIN, MAX } from '/js/type.js';

const TIME = 15, NAME_KEY = 'yoshik-type-name', HIM = 'yoshik', HIS = 167; // his best run; the board may know a faster one, never a slower one
const WORDS = [...new Set(('the be to of and in that have it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us is are was were been has had said each world still learn should through before move right too mean same tell does set three under while where much might down side own found house ever never always night light great small large big little young old long high low').split(' '))];
const $ = (id) => document.getElementById(id);
const wall = $('wall'), inp = $('in'), stage = $('stage'), end = $('end'), say = $('say'), root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get: (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

let words, typed, at, lines, line, W, H, state = 'ready', t0 = 0, keys, good, missed, best = HIS, scores = [], raf = 0, last = 0, big = null;

// ---------- the wall ----------
const caret = Object.assign(document.createElement('i'), { className: 'car idle' });
const ghost = Object.assign(document.createElement('i'), { className: 'me' }); ghost.innerHTML = '<b>yoshik</b>';
/** Letters of a line share its width. `pull` is how much each of them wants to be wider. Fills xs with where each begins. */
function share(l) {
  const n = l.text.length, span = MAX - MIN, ratio = W / H, clamp = (v) => Math.min(MAX, Math.max(MIN, v));
  const total = (base) => { let s = 0; for (let i = 0; i < n - 1; i++) s += metrics(l.text[i], clamp(base + l.pull[i] * span))[0]; return s; }; // without the space at the end
  let lo = MIN - span, hi = MAX; for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (total(m) > ratio) hi = m; else lo = m; }
  const base = (lo + hi) / 2, sx = ratio / total(base); let x = 0;
  for (let i = 0; i < n; i++) {
    const w = clamp(base + l.pull[i] * span); l.xs[i] = x * H * sx;
    l.el.children[i].style.fontVariationSettings = `"wdth" ${w.toFixed(1)}`; l.el.children[i].style.transform = `translateX(${l.xs[i].toFixed(1)}px) scaleX(${sx.toFixed(3)})`;
    x += metrics(l.text[i], w)[0];
  }
  l.xs[n] = W;
}
function measure() { W = wall.clientWidth; const h = stage.clientHeight; H = Math.round(Math.min(W / 7.4, h / 3.7, 190)); if (W < 700) H = Math.round(Math.min(W / 6.6, h / 3.9)); }
const step = () => H * 1.36;
function more() {
  // Words are put into a line until it is full at a comfortable width
  const want = W / H; let text = '', from = words.length, w = 0;
  const wide = (s) => [...s].reduce((a, c) => a + metrics(c, 74)[0], 0);
  for (let g = 0; g < 200; g++) {
    const next = WORDS[Math.floor(Math.random() * WORDS.length)]; if (next === words[words.length - 1]) continue;
    const s = text + next + ' ', v = wide(s);
    if (text && v > want * 1.12) { if (w > want * 0.8 || g > 60) break; continue; }
    text = s; w = v; words.push(next); if (v > want * 0.95) break;
  }
  const el = document.createElement('div'); el.className = 'ln'; el.style.fontSize = H + 'px';
  for (const c of text) el.append(Object.assign(document.createElement('span'), { textContent: c }));
  const l = { el, text, from, to: words.length, pull: new Array(text.length).fill(0), xs: [] }; let p = 0;
  l.start = words.slice(from).map((x) => { const s = p; p += x.length + 1; return s; });
  l.first = lines.length ? lines[lines.length - 1].first + lines[lines.length - 1].text.length : 0;
  lines.push(l); wall.append(el); share(l); return l;
}
function stand() { lines.forEach((l, i) => { const k = i - line; l.el.classList.toggle('gone', k < 0); l.el.style.setProperty('--far', k < 2 ? 1 : k < 3 ? 0.72 : 0.42); /* what is still far off lies deeper */ l.el.style.transform = `translateY(${((k + 0.32) * step()).toFixed(1)}px)`; }); }
function paint(i) {
  const l = lines.find((x) => i >= x.from && i < x.to); if (!l) return;
  const s = l.start[i - l.from], w = words[i], t = typed[i] || '';
  for (let j = 0; j < w.length; j++) l.el.children[s + j].className = j < t.length ? (t[j] === w[j] ? 'ok' : 'bad') : i < at ? 'bad' : '';
  if (t.length > w.length) l.el.children[s + w.length - 1].className = 'bad';
}
const spot = () => { const l = lines[line]; return l.start[at - l.from] + Math.min((typed[at] || '').length, words[at].length); };

// ---------- every picture ----------
function frame(now) {
  raf = 0; if (state === 'over') return;
  const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
  const l = lines[line], i = spot(); let moving = state === 'run';
  if (!reduce) for (let k = 0; k < l.pull.length; k++) { const goal = 0.34 * Math.exp(-(((k - i) / 1.15) ** 2)), d = goal - l.pull[k]; l.pull[k] += d * (1 - Math.exp(-dt * 17)); if (Math.abs(d) > 0.004) moving = true; }
  share(l);
  const y = 0.32 * step(); caret.style.height = H * 1.1 + 'px'; caret.style.fontSize = H + 'px';
  caret.style.transform = `translate(${(l.xs[i] - H * 0.035).toFixed(1)}px, ${(y - H * 0.05).toFixed(1)}px)`;
  if (state === 'run') {
    const t = (performance.now() - t0) / 1000; if (t >= TIME) return finish();
    $('clock').style.transform = `scaleX(${(1 - t / TIME).toFixed(4)})`;
    const g = (best * 5 / 60) * t; place(g); race(g, t);
  } else place(0);
  if (moving) raf = requestAnimationFrame(frame); else last = 0;
}
const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
function place(g) {
  let k = lines.findIndex((l) => g < l.first + l.text.length); if (k < 0) k = lines.length - 1; const l = lines[k], p = Math.max(0, g - l.first), a = Math.floor(p), x = l.xs[a] + ((l.xs[a + 1] ?? W) - l.xs[a]) * (p - a);
  ghost.style.opacity = k < line || k > line + 2 ? 0 : 1; ghost.style.height = H * 1.1 + 'px'; ghost.style.transform = `translate(${x.toFixed(1)}px, ${((k - line + 0.32) * step() - H * 0.05).toFixed(1)}px)`;
}
let said = 0;
function race(g, t) {
  const gap = countCorrect() - g, col = t < 0.8 ? '#fff' : gap >= 0 ? 'var(--go)' : 'var(--no)'; root.style.setProperty('--c', col);
  if (performance.now() - said < 260) return; said = performance.now(); const n = Math.round(Math.abs(gap) / 5);
  say.textContent = t < 0.8 ? 'Go' : n === 0 ? 'Neck and neck' : gap > 0 ? `You are ${n} ${n > 1 ? 'words' : 'word'} ahead` : `I am ${n} ${n > 1 ? 'words' : 'word'} ahead`;
}

// ---------- the test ----------
function reset(focus = true) {
  state = 'ready'; words = []; typed = []; at = 0; lines = []; line = 0; keys = good = 0; missed = {}; last = 0; inp.value = '';
  end.hidden = true; stage.hidden = false; $('again').hidden = false; root.style.setProperty('--c', '#fff'); $('clock').style.transform = 'none';
  say.textContent = `Start typing. My best is ${best} words a minute.`;
  wall.textContent = ''; measure(); for (let k = 0; k < 5; k++) more(); wall.append(ghost, caret); caret.classList.add('idle'); stand(); wake(); if (focus) inp.focus({ preventScroll: true });
}
/** What stands there now, not what was pressed: a letter deleted and typed again counts once. */
function countCorrect() {
  let n = 0;
  for (let i = 0; i <= at && i < words.length; i++) {
    const t = typed[i] || '', w = words[i];
    if (i < at && t === w) { n += w.length + 1; continue; } // the letters and the space
    for (let c = 0; c < t.length && c < w.length; c++) if (t[c] === w[c]) n++;
  }
  return n;
}
let idle = 0;
inp.addEventListener('input', () => {
  if (state === 'over') { inp.value = ''; return; }
  let v = inp.value.toLowerCase(); if (state === 'ready') { if (!v.trim()) { inp.value = ''; return; } state = 'run'; t0 = performance.now(); last = 0; }
  caret.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => caret.classList.add('idle'), 1200);
  const before = typed[at] || '', word = words[at];
  const cut = v.search(/\s/);
  if (cut >= 0) { // space: the word is handed in
    const t = v.slice(0, cut); inp.value = ''; if (!t) return wake();
    tally(before, t, word); typed[at] = t; keys++; if (t === word) good++; else for (let k = t.length; k < word.length; k++) { keys++; miss(word[k]); }
    at++; paint(at - 1);
    if (at >= lines[line].to) { line++; while (lines.length < line + 4) more(); wall.append(ghost, caret); stand(); }
    return wake();
  }
  if (v.length > word.length + 4) { v = v.slice(0, word.length + 4); inp.value = v; }
  tally(before, v, word); typed[at] = v; paint(at); wake();
});
function miss(c) { missed[c] = (missed[c] || 0) + 1; }
function tally(a, b, word) { for (let k = a.length; k < b.length; k++) { keys++; if (b[k] === word[k]) good++; else if (word[k]) miss(word[k]); } }
for (const e of ['paste', 'drop']) inp.addEventListener(e, (x) => x.preventDefault());
inp.addEventListener('keydown', (e) => {
  if (e.key === 'Backspace' && !inp.value && at > 0 && state === 'run') { // back into the word before, also on the line before
    e.preventDefault(); at--; inp.value = typed[at] || ''; if (at < lines[line].from) { line--; stand(); } paint(at); paint(at + 1); wake();
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Tab' && !e.shiftKey && state === 'run') { e.preventDefault(); reset(); }
  else if (state !== 'over' && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1 && document.activeElement !== inp && !/^(BUTTON|A)$/.test(document.activeElement.tagName)) inp.focus({ preventScroll: true });
});
stage.addEventListener('click', () => inp.focus({ preventScroll: true }));
const touchy = () => stage.classList.toggle('off', document.activeElement !== inp); inp.addEventListener('focus', touchy); inp.addEventListener('blur', touchy); touchy();
$('again').addEventListener('click', () => reset()); $('go').addEventListener('click', () => reset());

function finish() {
  state = 'over'; inp.blur(); const wpm = Math.round(countCorrect() / 5 / (TIME / 60)), acc = keys ? Math.round((good / keys) * 100) : 100, d = wpm - best;
  $('clock').style.transform = 'scaleX(0)'; root.style.setProperty('--c', d > 0 ? 'var(--go)' : '#fff'); say.textContent = 'Time'; $('again').hidden = true;
  stage.hidden = true; end.hidden = false; scrollTo(0, 0); requestAnimationFrame(() => requestAnimationFrame(() => scrollTo(0, 0))); // a phone's keyboard leaves the page scrolled
  const text = wpm + ' wpm', num = $('num'); num.setAttribute('aria-label', wpm + ' words a minute'); big = new Living(num, text, { gain: 1.2 }); num.style.fontSize = num.clientHeight + 'px'; big.size(num.clientWidth, num.clientHeight); big.spans.forEach((s, i) => s.style.setProperty('--i', i));
  $('verdict').textContent = d > 0 ? `That beats my ${best}. Fine.` : d === 0 ? `Exactly my ${best}. Again.` : d > -10 ? `I do ${best}. You were ${-d} short.` : `I do ${best}. Take your time.`;
  const worst = Object.entries(missed).sort((a, b) => b[1] - a[1]).slice(0, 3).map((x) => x[0]);
  $('fine').textContent = `${acc}% of your keys were right.` + (worst.length ? ` You missed ${worst.join(', ')} most.` : ' Not one miss.');
  const who = store.get(NAME_KEY); $('name').value = who; $('saved').textContent = ''; result = { wpm, acc }; draw(); if (who) save(who);
  rest();
}

/** The Again button only takes the keyboard once the hands have come to rest, or the next space would throw the result away. */
let calm = 0;
function rest() { clearTimeout(calm); calm = setTimeout(() => { if (state === 'over' && document.activeElement === document.body && !matchMedia('(hover: none)').matches) $('go').focus({ preventScroll: true }); }, 1100); }
document.addEventListener('keydown', () => { if (state === 'over') rest(); });

// ---------- the board ----------
let result = null;
function draw() {
  const who = store.get(NAME_KEY), b = $('board'); b.textContent = '';
  scores.slice(0, 8).forEach((s, i) => { const li = document.createElement('li'); li.style.setProperty('--i', i); if (s.name === who) li.className = 'you'; for (const [tag, v] of [['span', i + 1], ['span', s.name], ['b', s.wpm], ['span', s.acc + '%']]) li.append(Object.assign(document.createElement(tag), { textContent: v })); b.append(li); });
}
async function load() {
  try {
    const d = await (await fetch('/api/type-leaderboard', { cache: 'no-store' })).json(); if (!Array.isArray(d.scores)) return; scores = d.scores.map((s) => (s.name === HIM && s.wpm < HIS ? { ...s, wpm: HIS } : s)).sort((x, y) => y.wpm - x.wpm);
    const me = scores.find((s) => s.name === HIM); if (me && me.wpm > 0 && state !== 'run') { best = me.wpm; if (state === 'ready') say.textContent = `Start typing. My best is ${best} words a minute.`; } draw();
  } catch {}
}
async function save(name) {
  const r = result; $('saved').textContent = 'Saving';
  try {
    const a = await fetch('/api/type-leaderboard', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, ...r }) }), d = await a.json(); if (!d.ok) throw 0;
    $('saved').textContent = d.best ? `On the board as ${name}.` : `Your best on the board is higher, ${name}.`;
    if (d.best) { scores = scores.filter((s) => s.name !== name).concat({ name, ...r }).sort((x, y) => y.wpm - x.wpm); draw(); }
  } catch { $('saved').textContent = 'The board did not take it. Your run still counts here.'; }
}
$('form').addEventListener('submit', (e) => {
  e.preventDefault(); const v = $('name').value.toLowerCase().replace(/[^a-z0-9 _-]/g, '').slice(0, 16).trim(); // the same cleaning as on the server
  if (!v) { $('saved').textContent = 'Letters, numbers, spaces, - and _ only.'; $('name').focus(); return; } $('name').value = v; store.set(NAME_KEY, v); if (result) save(v);
});

let wide = 0;
new ResizeObserver(() => {
  if (state === 'over') { const n = $('num'); if (big && n.clientWidth) { n.style.fontSize = n.clientHeight + 'px'; big.size(n.clientWidth, n.clientHeight); } return; }
  if (!stage.clientWidth) return; if (state === 'ready') { if (wide !== stage.clientWidth + ':' + stage.clientHeight) { wide = stage.clientWidth + ':' + stage.clientHeight; reset(false); } return; }
  measure(); lines.forEach((l) => { l.el.style.fontSize = H + 'px'; share(l); }); stand(); wake(); // a phone's keyboard came up in the middle of it
}).observe(document.body);
reset(!matchMedia('(hover: none)').matches); load();
