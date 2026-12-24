// The extension's own rules in small, over invented rows: the two-archive merge (src/archive.js), what Reddit would still list
// (extension/shared/hydration.js), the order (shared/sort.js) and the removal check that fails closed (src/blocklistClient.js).
const root = document.querySelector('.rs');
const USER = 'quiet_kettle', DAY = 86400, NOW = Math.floor(Date.now() / 1000);
// [id, kind, days ago, score, where, text, sub, live now, archived copy is already "[removed]"]
const ROWS = [
  ['c1', 't1', 2, 36, 'a', 'Check the drainage before anything else.', 'houseplants'],
  ['p1', 't3', 24, 412, 'ap', 'Is my monstera dramatic, or dying?', 'houseplants'],
  ['c2', 't1', 30, 58, 'p', 'Guy lines. All of them. Every time.', 'camping'],
  ['p2', 't3', 41, 88, 'ap', 'Forty eight hours in the fridge', 'Breadit', 'deleted'],
  ['p3', 't3', 90, 1240, 'a', 'My neighbours can hear me type now', 'MechanicalKeyboards'],
  ['c3', 't1', 150, 17, 'ap', '[removed]', 'typography', 'removed', true],
  ['p4', 't3', 205, 640, 'p', 'First try at the moon with a kit lens', 'astrophotography'],
  ['c4', 't1', 280, 27, 'ap', 'Use the two second timer.', 'astrophotography', 'removed'],
  ['p5', 't3', 372, 31, 'a', 'Grinder settings I keep forgetting', 'coffee'],
];
const all = ROWS.map(([id, kind, days, score, where, text, sub, live, gone]) => ({ id, kind, created_utc: NOW - days * DAY, days, score, where, text, sub, live: live || 'ok', gone }));

const normalizeUsername = (input) => String(input || '').trim().replace(/^https?:\/\/(www\.|old\.|new\.)?reddit\.com/i, '').replace(/^\/+/, '').replace(/^(u|user)\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '').trim();
const sha = async (name) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(normalizeUsername(name).toLowerCase())))].map((b) => b.toString(16).padStart(2, '0')).join('');

function mergeArchiveItems(...lists) {
  const seen = new Set(), merged = [];
  for (const item of lists.flat()) if (item?.id && !seen.has(item.id)) { seen.add(item.id); merged.push(item); }
  return merged.sort((a, b) => (b.created_utc || 0) - (a.created_utc || 0));
}
const hotRank = (s, t) => Math.log10(Math.max(Math.abs(s), 1)) + Math.sign(s) + t / 45000;
const ORDER = { new: (a, b) => b.created_utc - a.created_utc, hot: (a, b) => hotRank(b.score, b.created_utc) - hotRank(a.score, a.created_utc), top: (a, b) => b.score - a.score || b.created_utc - a.created_utc };

const on = { arctic: true, pull: true, slow: false, signed: true, asked: false, listdown: false };
let sort = 'new', saved = [], run = 0;
const $ = (s) => root.querySelector(s);
const ago = (d) => (d < 30 ? `${d}d` : d < 365 ? `${Math.round(d / 30)}mo` : `${Math.floor(d / 365)}y`);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

function column(name, letter, answered, note, dropped) {
  const box = $(`[data-col="${letter}"]`), list = box.querySelector('ul');
  box.classList.toggle('off', !answered);
  box.querySelector('small').textContent = note;
  list.replaceChildren(...all.filter((r) => r.where.includes(letter)).map((r) => {
    const li = el('li', dropped.has(r.id + letter) ? 'dupe' : '');
    li.append(el('b', '', r.id), el('span', '', r.text), el('em', '', dropped.has(r.id + letter) ? 'same id' : ago(r.days)));
    return li;
  }));
}

async function draw(animate) {
  const me = ++run;
  const hash = await sha(USER);
  if (me !== run) return;
  const list = new Set(on.asked ? [hash] : []);
  const blocked = on.listdown || list.has(hash); // any failure to read the list answers "restricted"
  const arctic = !blocked && on.arctic, pull = !blocked && on.pull && !on.slow;
  $('.rs-hash').textContent = `sha256("${USER}") = ${hash.slice(0, 16)}…`;
  const check = $('.rs-check');
  check.textContent = on.listdown ? 'removal list unreachable' : list.has(hash) ? 'on the removal list' : 'not on the removal list';
  check.classList.toggle('stop', blocked);
  const dupes = new Set(arctic && pull ? all.filter((r) => r.where === 'ap').map((r) => r.id + 'p') : []);
  column('Arctic Shift', 'a', arctic, blocked ? 'not asked' : on.arctic ? 'answered' : 'timed out', dupes);
  column('PullPush', 'p', pull, blocked ? 'not asked' : !on.pull ? 'rate limited' : on.slow ? 'slow: left behind after 2 s' : 'answered', dupes);

  const got = (l) => all.filter((r) => r.where.includes(l));
  let rows = mergeArchiveItems(arctic ? got('a') : [], pull ? got('p') : []);
  let offline = false;
  if (!blocked && !rows.length && !arctic && saved.length) { rows = saved; offline = true; }
  else if (rows.length) saved = rows;
  const merged = rows.length;
  // Signed in, Reddit is asked about every row. Signed out it refuses, so the archived copy is all there is.
  rows = rows.filter((r) => !(on.signed && r.live !== 'ok') && !r.gone);
  rows.sort(ORDER[sort]);

  const posts = rows.filter((r) => r.kind === 't3').length, comments = rows.length - posts;
  const n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;
  let title, note;
  if (blocked) { title = `u/${USER} is not available on Rosint`; note = 'This account’s history is restricted, or the removal check could not be confirmed. Rosint shows nothing when it cannot confirm.'; }
  else if (!rows.length) { title = 'The archives aren’t answering'; note = 'Arctic Shift and PullPush are overloaded or rate limiting, and this browser has no saved copy of this profile yet.'; }
  else {
    title = `${n(posts, 'post')} and ${n(comments, 'comment')} restored`;
    note = offline ? 'The archives aren’t answering, so this is what your browser saved.' : on.signed ? 'From public archives, checked against Reddit just now. Deleted and removed items are left out.' : 'From public archives. Scores and text are as they were saved and may have changed since.';
  }
  $('.rs-title').textContent = title;
  $('.rs-note').textContent = note;
  $('.rs-sum').textContent = blocked ? 'No archive is asked at all.' : `${n(merged, 'row')} after the merge, ${merged - rows.length} left out`;

  const out = $('.rs-rows');
  const before = new Map([...out.children].map((li) => [li.dataset.id, li.getBoundingClientRect().top]));
  out.replaceChildren(...rows.map((r) => {
    const li = el('li', r.kind === 't3' ? 'post' : ''); li.dataset.id = r.id;
    const meta = el('p', 'rs-meta', `r/${r.sub} · ${ago(r.days)} ago${r.kind === 't1' ? ' · comment' : ''}`);
    if (!on.signed || offline) meta.append(el('i', '', 'archived copy'));
    li.append(meta, el('p', 'rs-text', r.text), el('span', 'rs-score', r.score.toLocaleString('en-US')));
    return li;
  }));
  if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    [...out.children].forEach((li, i) => {
      const was = before.get(li.dataset.id), now = li.getBoundingClientRect().top;
      if (was === undefined) li.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 360, delay: i * 30, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'backwards' });
      else if (was !== now) li.animate([{ transform: `translateY(${was - now}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.23,1,.32,1)' });
    });
  }
}

root.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => {
  const k = b.dataset.k; on[k] = !on[k]; b.setAttribute('aria-pressed', String(on[k])); draw(true);
}));
root.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => {
  sort = b.dataset.s; root.querySelectorAll('[data-s]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); draw(true);
}));
draw(false);
