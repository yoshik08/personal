const root = document.querySelector('.at');
if (root) {
  const W = [100, 100, 50, 25], N = ['Lecture', 'Tutorial', 'Practical', 'Skilling'];
  const c = [[24, 21], [8, 7], [12, 11], [10, 9]];
  let target = 85;
  const pct = (a, d) => Math.ceil((a * 100) / d - 1e-9);
  const step = (l, i, j) => `<div class="at-s"><span>${l}</span><button type="button" data-i="${i}" data-j="${j}" data-d="-1" aria-label="Fewer ${l}">-</button><b></b><button type="button" data-i="${i}" data-j="${j}" data-d="1" aria-label="More ${l}">+</button></div>`;
  root.innerHTML = N.map((n, i) => `<div class="at-r"><h3>${n}</h3>${step('held', i, 0)}${step('attended', i, 1)}<p></p></div>`).join('') + `<div class="at-r at-t"><h3>Course</h3><output></output>${step('target %', 4, 0)}<p></p></div>`;
  const rows = [...root.querySelectorAll('.at-r')];
  const draw = () => {
    let a = 0, d = 0;
    c.forEach(([h, t], i) => { a += t * W[i]; d += h * W[i]; });
    const now = d ? pct(a, d) : 0;
    c.forEach(([h, t], i) => {
      const [hb, tb] = rows[i].querySelectorAll('b'); hb.textContent = h; tb.textContent = t;
      let n = 0, s = 'Not held yet.';
      if (d && now >= target) { while (n < 999 && pct(a, d + (n + 1) * W[i]) >= target) n++; s = `Can miss ${n}.`; }
      else if (d) { while (n < 999 && pct(a + n * W[i], d + n * W[i]) < target) n++; s = n < 999 ? `Attend ${n} in a row.` : 'Out of reach.'; }
      rows[i].querySelector('p').textContent = s;
    });
    rows[4].querySelector('b').textContent = target;
    rows[4].querySelector('output').textContent = d ? now + '%' : '-';
    rows[4].querySelector('p').textContent = !d ? '' : now >= target ? 'On or above target.' : 'Below target.';
  };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const i = +b.dataset.i, j = +b.dataset.j, v = +b.dataset.d;
    if (i === 4) target = Math.min(100, Math.max(50, target + v * 5));
    else { c[i][j] = Math.max(0, Math.min(99, c[i][j] + v)); if (c[i][1] > c[i][0]) c[i][1 - j] = c[i][j]; }
    draw();
  });
  draw();
}
