// The attendance maths of Attenly (lib/math.ts), ported: weights, rounding up, and budgets found by stepping the figure the app shows.
export const KEYS = ['L', 'T', 'P', 'S'];
export const W = { L: 100, T: 100, P: 50, S: 25 };
export const ceilPct = (num, den) => Math.ceil((num * 100) / den - 1e-9) || 0;

/** c: { L: [attended, held], ... }; plan: classes of one type still to come, [key, attended, missed]. */
export function pct(c, plan) {
  let a = 0, d = 0;
  for (const k of KEYS) {
    const [att, held] = c[k] || [0, 0], yes = plan?.[0] === k ? plan[1] : 0, no = plan?.[0] === k ? plan[2] : 0;
    if (held <= 0 && yes + no <= 0) continue;
    a += ((held > 0 ? Math.min(att, held) : 0) + yes) * W[k];
    d += (held + yes + no) * W[k];
  }
  return d > 0 ? ceilPct(a, d) : null;
}

/** How many of one type you can miss in a row, or must attend in a row. Null when the course has none. */
export function budget(c, target, k) {
  if ((c[k]?.[1] ?? 0) <= 0) return null;
  const now = pct(c);
  if (now >= target) {
    let spare = 0;
    while (spare < 999 && pct(c, [k, 0, spare + 1]) >= target) spare++;
    return { spare, needed: 0 };
  }
  const reaches = (n) => pct(c, [k, n, 0]) >= target;
  let lo = 0, hi = 1;
  while (!reaches(hi)) { if (hi > 1e6) return { spare: 0, needed: Infinity }; lo = hi; hi *= 2; }
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (reaches(mid)) hi = mid; else lo = mid; }
  return { spare: 0, needed: hi };
}

// ---------- the page ----------
if (typeof document !== 'undefined') for (const root of document.querySelectorAll('.at')) {
  const COURSES = {
    'Algorithms': { L: [34, 40], T: [10, 12], P: [18, 22] },
    'Databases': { L: [36, 38], P: [20, 22] },
    'Networks': { L: [25, 36], P: [12, 18] },
  };
  const ONE = { L: 'lecture', T: 'tutorial', P: 'practical', S: 'skilling session' };
  const NAME = { L: 'Lectures', T: 'Tutorials', P: 'Practicals', S: 'Skilling' };
  const many = (n, k) => `${n} ${ONE[k]}${n === 1 ? '' : 's'}`;
  let course = 'Algorithms', c, target = 85, history = [], last = null;
  root.innerHTML = `<div class="at-tabs" role="group" aria-label="Course">${Object.keys(COURSES).map((n) => `<button type="button" data-course="${n}">${n}</button>`).join('')}</div>
<div class="at-head">
  <div class="at-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle class="at-arc" cx="60" cy="60" r="52" pathLength="100"/><line class="at-mark" x1="102" y1="60" x2="119" y2="60"/></svg><output></output></div>
  <div class="at-say" aria-live="polite"><strong></strong><span></span></div>
</div>
<div class="at-rows"></div>
<div class="at-foot">
  <label>Target <b></b><input type="range" min="50" max="100" value="85" step="1"></label>
  <button type="button" data-undo>Undo</button><button type="button" data-reset>Start over</button>
</div>`;
  const $ = (s) => root.querySelector(s);
  const rows = $('.at-rows');
  const load = (n) => {
    course = n; c = structuredClone(COURSES[n]); history = []; last = null;
    rows.innerHTML = KEYS.filter((k) => c[k]).map((k) => `<div class="at-r" data-k="${k}">
<p class="at-name">${NAME[k]} <b></b><em></em></p>
<div class="at-btns"><button type="button" data-k="${k}" data-v="1" aria-label="Attend one more ${ONE[k]}">+ went</button><button type="button" data-k="${k}" data-v="0" aria-label="Miss one more ${ONE[k]}">+ missed</button></div>
<div class="at-dots" aria-hidden="true"></div></div>`).join('');
    draw();
  };
  const draw = () => {
    const now = pct(c), ok = now >= target;
    root.querySelectorAll('[data-course]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.course === course)));
    const tone = ok ? 'ok' : now >= 75 ? 'thin' : 'red';
    $('.at-head').dataset.tone = tone;
    $('output').innerHTML = `${now}<small>%</small>`;
    $('.at-arc').style.strokeDasharray = `${now} 100`;
    $('.at-mark').style.transform = `rotate(${target * 3.6}deg)`;
    // the headline speaks for the first class type, the way a student asks it
    const k = KEYS.find((x) => c[x]), b = budget(c, target, k);
    let head, sub;
    if (ok) {
      head = b.spare ? `You can miss ${many(b.spare, k)}` : `Miss nothing`;
      sub = b.spare ? `and still show ${target}% or more.` : `The next ${ONE[k]} you skip takes you under ${target}%.`;
    } else {
      head = Number.isFinite(b.needed) ? `Attend ${many(b.needed, k)}` : 'Out of reach';
      sub = Number.isFinite(b.needed) ? `in a row to get back to ${target}%.` : `${target}% cannot be reached.`;
    }
    $('.at-say strong').textContent = head;
    $('.at-say span').textContent = sub;
    for (const row of rows.children) {
      const k = row.dataset.k, [a, d] = c[k], b = budget(c, target, k);
      row.querySelector('b').textContent = `${a}/${d}`;
      const em = row.querySelector('em');
      em.textContent = ok ? (b.spare ? `${b.spare} to spare` : 'none spare') : Number.isFinite(b.needed) ? `attend ${b.needed}` : 'out of reach';
      em.dataset.tone = ok ? (b.spare ? 'ok' : 'none') : tone;
      // one dot a class: attended, missed, then what you may skip or have to attend
      const more = ok ? Math.min(b.spare, 12) : Math.min(b.needed, 12);
      const dots = [...Array(a).fill('in'), ...Array(d - a).fill('out'), ...Array(more).fill(ok ? 'free' : 'must')];
      row.querySelector('.at-dots').innerHTML = dots.map((x, i) => `<i class="${x}${last === k && i === d - 1 ? ' new' : ''}"></i>`).join('');
    }
    $('.at-foot b').textContent = `${target}%`;
    $('input').value = target;
    $('[data-undo]').disabled = !history.length;
  };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.course) return load(b.dataset.course);
    if (b.hasAttribute('data-reset')) { target = 85; return load(course); }
    if (b.hasAttribute('data-undo')) { const h = history.pop(); if (h) { c = h; last = null; draw(); } return; }
    const k = b.dataset.k, v = +b.dataset.v;
    if (c[k][1] >= 80) return;
    history.push(structuredClone(c));
    // missed classes are kept after attended ones so the dots stay in order
    c[k] = [c[k][0] + v, c[k][1] + 1]; last = k; draw();
  });
  $('input').addEventListener('input', (e) => { target = +e.target.value; last = null; draw(); });
  load(course);
}
