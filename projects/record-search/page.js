const r = document.querySelector('.rs');
if (r) {
  const $ = (s) => r.querySelector(s), T = $('[data-t]'), P = $('[data-p]'), V = $('.rs-v');
  let t, p, lps, i, j, n, naive, hits, timer, msg;
  const stop = () => { clearInterval(timer); timer = 0; $('[data-play]').textContent = 'Play'; };
  const build = (s) => { const a = [0]; let len = 0, k = 1; while (k < s.length) { if (s[k] === s[len]) a[k++] = ++len; else if (len > 0) len = a[len - 1]; else a[k++] = 0; } return a; };
  const count = () => { let c = 0; for (let a = 0; a + p.length <= t.length; a++) for (let b = 0; b < p.length; b++) { c++; if (t[a + b] !== p[b]) break; } return c; };
  const cells = (s, f, off = 0) => `<div class="rs-r" style="padding-left:${off * 1.5}em">${[...s].map((c, x) => `<span class="${f(x)}">${c === ' ' ? '&nbsp;' : c.replace('<', '&lt;').replace('&', '&amp;')}</span>`).join('')}</div>`;
  const draw = () => {
    const off = Math.max(0, i - j);
    V.innerHTML = `<div class="rs-s">${cells(t, (x) => (hits.some((h) => x >= h && x < h + p.length) ? 'hit' : x === i ? 'at' : ''))}${p ? cells(p, (x) => (x < j ? 'ok' : x === j ? 'at' : ''), off) : ''}</div><p>${msg}</p><p>Failure table</p><div class="rs-s">${cells(p, () => '')}${cells(lps.join(''), () => 'num')}</div><p><b>${n}</b> comparisons so far. The naive way needs <b>${naive}</b> in total.</p>`;
  };
  const reset = () => { stop(); t = T.value; p = P.value; lps = p ? build(p) : []; i = j = n = 0; hits = []; naive = p ? count() : 0; msg = 'Ready.'; draw(); };
  const step = () => {
    if (!p || i >= t.length) { msg = `Done. ${hits.length} match${hits.length === 1 ? '' : 'es'}.`; stop(); return draw(); }
    n++;
    if (t[i] === p[j]) { i++; j++; msg = 'Same letter. Both move on.'; if (j === p.length) { hits.push(i - j); j = lps[j - 1]; msg = 'Found one.'; } }
    else if (j > 0) { j = lps[j - 1]; msg = `Different. The pattern slides, ${j} letter${j === 1 ? '' : 's'} already matched.`; }
    else { i++; msg = 'Different at the first letter. Next one.'; }
    draw();
  };
  T.oninput = P.oninput = reset;
  $('[data-step]').onclick = () => { stop(); step(); };
  $('[data-reset]').onclick = reset;
  $('[data-play]').onclick = () => { if (timer) return stop(); if (i >= t.length) reset(); timer = setInterval(step, 450); $('[data-play]').textContent = 'Pause'; };
  reset();
}
