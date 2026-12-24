// The letter scoring of src/shared/diagnose.ts, with the weights of tuning.ts, run on what is typed here.
const root = document.querySelector('.ww'), $ = (s) => root.querySelector(s);
const LINES = ['the quick fox may jump over a lazy dog', 'we should think about their point of view', 'people often write more than they need to', 'just keep your hands still and look ahead'];
const WORDS = 'about after again also because before between both change could down each even every first from good great have help here high home just keep kind know large last late like line little long look make many more most move much must name need never next number only other over part people place point present public right same school seem should small some still such system take than that their them then there these they thing think this those through time under very want way well what when where which while will with without word work world would write year your zone quick jump lazy box quiz vex'.split(' ');
let n, pos, last, seen, stats;
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
function reset() { n = 0; pos = 0; last = 0; seen = new Set(); stats = {}; line(); paint(); }
function line() { pos = 0; last = 0; seen = new Set(); $('.ww-line').innerHTML = [...LINES[n % LINES.length]].map((c) => `<span>${c}</span>`).join(''); mark(); $('.ww-in').value = ''; }
function mark() { [...$('.ww-line').children].forEach((s, i) => s.classList.toggle('at', i === pos)); }
function key(ch, t) {
  const text = LINES[n % LINES.length], want = text[pos], ok = ch === want, first = !seen.has(pos), el = $('.ww-line').children[pos];
  if (first && /[a-z]/.test(want)) {
    const s = (stats[want] ||= { a: 0, e: 0, ms: [], runs: new Set() });
    s.a++; s.runs.add(n); if (!ok) s.e++;
    const gap = t - last;
    if (ok && last && gap < 2000) s.ms.push(gap);
  }
  seen.add(pos);
  if (!ok) { el.classList.add('bad'); last = 0; return; }
  el.classList.add('done'); last = t; pos++;
  if (pos === text.length) { n++; line(); } else mark();
  paint();
}
function score() {
  const all = Object.entries(stats);
  const bMs = med(all.flatMap(([, s]) => s.ms)) || 200;
  const A = all.reduce((v, [, s]) => v + s.a, 0), E = all.reduce((v, [, s]) => v + s.e, 0), bErr = A ? E / A : 0.03;
  const corpus = WORDS.join(' ');
  return all.map(([c, s]) => {
    const err = (s.e + 12 * bErr) / (s.a + 12), m = med(s.ms);
    const ms = m === null ? bMs : (s.ms.length * m + 6 * bMs) / (s.ms.length + 6);
    const lag = Math.max(0, ms - bMs), extra = Math.max(0, err - bErr), cost = lag + extra * 3.5 * bMs;
    const impact = (corpus.split(c).length - 1) / corpus.length * 100 * cost * (s.a / (s.a + 15));
    const learning = s.a < 15 || s.runs.size < 2;
    const weak = !learning && impact >= 12 && (extra >= 0.04 || lag >= bMs * 0.12);
    return { c, s, ms, cost, impact, weak, learning, heat: Math.min(1, cost / (bMs * 0.6)) };
  }).sort((a, b) => b.impact - a.impact);
}
function paint() {
  const r = score(), by = Object.fromEntries(r.map((x) => [x.c, x]));
  root.querySelectorAll('[data-k]').forEach((k) => { const x = by[k.dataset.k]; k.style.setProperty('--h', x ? Math.round(x.heat * 100) + '%' : '0%'); k.classList.toggle('weak', !!x?.weak); k.classList.toggle('seen', !!x); });
  let top = r.filter((x) => x.weak).slice(0, 3);
  if (top.length) top = top.filter((x) => x.impact >= top[0].impact * 0.4);
  $('.ww-why').textContent = top.length ? top.map((x) => `${x.c}: ${x.s.e} of ${x.s.a} first tries missed, ${Math.round(x.ms)} ms`).join('. ') + '.' : !r.length ? 'Nothing measured yet.' : r.every((x) => x.learning) ? 'Learning. Too few tries to call any letter weak.' : 'No letter stands out from the rest.';
  const pick = top.length ? WORDS.map((w) => [w, top.filter((x) => w.includes(x.c)).length]).filter((w) => w[1]).sort((a, b) => b[1] - a[1]).slice(0, 14).map((w) => w[0]) : [];
  $('.ww-words').textContent = pick.length ? 'Practice round: ' + pick.join(' ') : '';
}
$('.ww-kb').innerHTML = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map((row) => `<div>${[...row].map((c) => `<span data-k="${c}">${c}</span>`).join('')}</div>`).join('');
const inp = $('.ww-in');
inp.addEventListener('input', (e) => { const t = performance.now(); for (const c of (e.data || '').toLowerCase()) key(c, t); inp.value = ''; });
$('.ww-x').addEventListener('click', () => { reset(); inp.focus(); });
reset();
