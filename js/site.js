// Shared by all pages: titles that fill their line, covers that trade width, films that play while somebody looks,
// the step-by-step pictures, and the cover that turns into the page behind it.
import { Living, setCover } from './type.js';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const thrifty = reduce || navigator.connection?.saveData;
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const hero = document.querySelector('.hero');
if (hero) import('./room.js').then((m) => m.room(hero));

// ---------- covers ----------
const solo = new ResizeObserver((es) => es.forEach((e) => setCover(e.target, e.contentRect.width, e.contentRect.height, Math.max(18, innerWidth * 0.022))));

/** Covers in one line trade width. Nothing is laid out again while they move: every cover is as wide as it can get from the
 *  start, and only slides and shows more or less of itself. Films and letters keep their size. */
function wallOrRows() { return $$('.trade').filter((l) => l.querySelector('.cov')).map((l) => new Trade(l)); }
class Trade {
  constructor(line) {
    this.line = line; this.cells = [...line.children]; this.covs = this.cells.map((c) => c.querySelector('.cov')); this.notes = this.cells.map((c) => c.querySelector('.cov-l'));
    this.ins = this.covs.map((c) => c.firstElementChild); this.covs.forEach((c) => c.querySelector('.edge') || c.appendChild(Object.assign(document.createElement('i'), { className: 'edge' })));
    const n = this.cells.length; this.base = this.cells.map((c) => +(c.dataset.grow || 1)); this.at = [...this.base]; this.v = this.base.map(() => 0); this.pick = -1; this.raf = 0;
    this.tilt = this.cells.map(() => [0, 0, 0, 0, 0, 0]); // x, y, lift: now and wanted
    this.goals = (p) => this.base.map((b, i) => (p < 0 ? b : i === p ? Math.max(...this.base) * (n > 3 ? 1.75 : 1.5) : b * 0.9));
    this.cells.forEach((c, i) => {
      c.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') this.choose(i); });
      c.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || reduce || this.stack) return; const w = this.w?.[i] || 1, x = (e.clientX - this.left - this.x[i]) / w - 0.5, y = (e.clientY - this.line.getBoundingClientRect().top) / this.H - 0.5; this.tilt[i][3] = -Math.max(-0.5, Math.min(0.5, y)) * 5; this.tilt[i][4] = Math.max(-0.5, Math.min(0.5, x)) * 6; this.go(); });
      c.addEventListener('focusin', () => { if (c.querySelector(':focus-visible')) this.choose(i); });
    });
    line.addEventListener('pointerleave', () => this.choose(-1));
    line.addEventListener('focusout', (e) => { if (!line.contains(e.relatedTarget)) this.choose(-1); });
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(line);
  }
  stop() { this.ro.disconnect(); cancelAnimationFrame(this.raf); }
  widths(at) { const sum = at.reduce((a, b) => a + b, 0), free = this.W - this.gap * (this.cells.length - 1); return at.map((a) => (a / sum) * free); }
  size() {
    const cs = getComputedStyle(this.line);
    this.stack = cs.flexDirection === 'column'; this.W = this.line.clientWidth; this.gap = parseFloat(cs.columnGap) || 0; this.H = this.covs[0].clientHeight; this.left = this.line.getBoundingClientRect().left;
    this.line.classList.toggle('run', !this.stack);
    const all = this.cells.map((_, p) => this.widths(this.goals(p)));
    this.rest = this.widths(this.base); this.max = this.rest.map((_, i) => all[i][i] + 1);
    let x = 0; this.home = this.rest.map((w) => { const q = x; x += w + this.gap; return q; });
    this.cells.forEach((c, i) => {
      const m = this.stack ? this.W : this.max[i], low = this.stack ? m : Math.min(...all.map((a) => a[i]));
      c.style.width = this.stack ? '' : this.rest[i].toFixed(2) + 'px'; this.covs[i].style.width = this.stack ? '' : m.toFixed(2) + 'px'; if (this.notes[i]) this.notes[i].style.width = this.stack ? '' : low.toFixed(0) + 'px';
      setCover(this.covs[i], m, this.H, undefined, low);
      if (this.stack) { this.covs[i].style.transform = this.ins[i].style.transform = ''; if (this.notes[i]) this.notes[i].style.transform = ''; }
    });
    if (!this.stack) this.draw();
  }
  choose(i) {
    if (i === this.pick || this.stack) return; const was = this.pick; this.pick = i; this.left = this.line.getBoundingClientRect().left;
    this.covs.forEach((c, k) => { c.style.transformOrigin = `${(this.max[k] - (this.w?.[k] || this.rest[k]) * (k === i ? 0.62 : 0.5)).toFixed(0)}px 50%`; });
    if (was >= 0) { this.cells[was].classList.remove('pick'); this.tilt[was].fill(0, 3); } if (i >= 0) { this.cells[i].classList.add('pick'); this.tilt[i][5] = 1; }
    look(i >= 0 ? this.cells[i] : null, this.line); this.go();
  }
  go() { if (!this.raf) { this.t = 0; this.raf = requestAnimationFrame((t) => this.run(t)); } }
  run(t) {
    const dt = this.t ? Math.min(0.032, (t - this.t) / 1000) : 0.008; this.t = t; let still = true;
    const k = reduce ? 80 : 11.5, goals = this.goals(this.pick);
    for (let i = 0; i < goals.length; i++) {
      // exact critically damped spring: the same movement at 60 and at 180 pictures a second
      const x = this.at[i] - goals[i], q = (this.v[i] + k * x) * dt, e = Math.exp(-k * dt); this.v[i] = (this.v[i] - k * q) * e; this.at[i] = goals[i] + (x + q) * e;
      if (Math.abs(this.at[i] - goals[i]) > 0.0008 || Math.abs(this.v[i]) > 0.004) still = false; else { this.at[i] = goals[i]; this.v[i] = 0; }
      const f = this.tilt[i], g = 1 - Math.exp(-dt * 9); for (let j = 0; j < 3; j++) { const d = f[j + 3] - f[j]; if (Math.abs(d) > 0.004) { f[j] += d * g; still = false; } else f[j] = f[j + 3]; }
    }
    this.draw(); this.raf = still ? 0 : requestAnimationFrame((q) => this.run(q));
  }
  draw() {
    this.w = this.widths(this.at); this.x = []; let x = 0;
    this.w.forEach((w, i) => {
      this.x[i] = x; const dx = x - this.home[i], [rx, ry, up] = this.tilt[i], c = this.covs[i], tip = Math.abs(rx) + Math.abs(ry) + up > 0.002;
      // The outside slides to the left and cuts, the inside slides back by as much: the cover stands still and shows less.
      // Two slides, no new layout and no new paint; the graphics card does all of it.
      const cut = this.max[i] - w;
      c.style.transform = `translate3d(${(dx - cut).toFixed(2)}px,0,0)` + (tip ? ` perspective(1300px) translate3d(0,${(-7 * up).toFixed(2)}px,${(9 * up).toFixed(1)}px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)` : '');
      this.ins[i].style.transform = `translate3d(${cut.toFixed(2)}px,0,0)`;
      if (this.notes[i]) this.notes[i].style.transform = `translate3d(${dx.toFixed(2)}px,0,0)`;
      x += w + this.gap;
    });
  }
}

// ---------- one film at a time: the cover somebody points at, otherwise the one nearest the middle of the window ----------
const inSight = new Set(); let running = null, held = null, lookAt = 0;
function run(cell) { if (cell === running) return; if (running) $$('video', running).forEach((v) => v.pause()); running = cell; if (cell && !thrifty) $$('video', cell).forEach((v) => v.play().catch(() => {})); }
function nearest() { let best = null, d = 1e9; inSight.forEach((c) => { const r = c.getBoundingClientRect(), q = Math.abs(r.top + r.height / 2 - innerHeight / 2) + r.left * 0.02; if (q < d) { d = q; best = c; } }); return best; }
function look(cell) { held = cell; clearTimeout(lookAt); if (cell) run(cell); else lookAt = setTimeout(() => run(nearest()), 220); }
const sight = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? inSight.add(e.target) : inSight.delete(e.target))); if (!held) { clearTimeout(lookAt); lookAt = setTimeout(() => run(nearest()), 160); } }, { threshold: 0.55 });
$$('.cell').forEach((c) => sight.observe(c)); $$('.next').forEach((c) => sight.observe(c));

let trades = wallOrRows();
$$('.next .cov').forEach((c) => solo.observe(c));

// ---------- the wall of all projects: as many lines as the window needs, and a filter ----------
const wall = document.querySelector('[data-wall]');
if (wall) {
  const cells = [...wall.children]; let per = 0, kind = '';
  const build = (force) => {
    const n = innerWidth < 860 ? 1 : innerWidth < 1240 ? 3 : 4;
    if (n === per && !force) return; per = n;
    const show = cells.filter((c) => !kind || c.dataset.on.split('|').includes(kind));
    trades.forEach((t) => t.stop()); wall.textContent = ''; trades = [];
    // Lines of 4 and 3 in turn, and never a single one left over
    for (let i = 0, r = 0; i < show.length; r++) {
      let q = n === 1 ? 1 : r % 2 ? n - 1 : n; const left = show.length - i; if (left <= n) q = left; else if (q > 2 && left - q === 1) q -= 1;
      const line = Object.assign(document.createElement('div'), { className: 'trade covers' }); line.dataset.n = q; line.append(...show.slice(i, i + q)); wall.append(line); i += q; trades.push(new Trade(line));
    }
  };
  build();
  addEventListener('resize', () => build());
  const btns = $$('.filter button');
  const choose = (k) => { kind = k; btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === k))); build(true); };
  btns.forEach((b) => b.addEventListener('click', () => { const go = () => choose(b.dataset.k); history.replaceState(null, '', b.dataset.k ? '#' + encodeURIComponent(b.dataset.k) : location.pathname); if (document.startViewTransition && !reduce) document.startViewTransition(go); else go(); }));
  const want = decodeURIComponent(location.hash.slice(1)); if (btns.some((b) => b.dataset.k === want)) choose(want);
}

// ---------- lines that give way to the pointer ----------
$$('.living').forEach((el) => {
  const line = new Living(el, el.dataset.living, { gain: 1.3 }); if (!reduce && el.closest('.top')) line.rise();
  const area = el.closest('.top-t, .more, .foot-mail') || el;
  const ro = new ResizeObserver(() => { const w = el.clientWidth, h = el.clientHeight; el.style.fontSize = h + 'px'; line.size(w, h); });
  ro.observe(el);
  if (!reduce) line.follow(area);
});

// ---------- films ----------
const films = $$('video.m');
if (matchMedia('(max-width: 860px)').matches) films.forEach((v) => { if (v.dataset.m) { v.poster = v.dataset.mp; v.src = v.dataset.m; } });
if (films.length) {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target;
    if (e.isIntersecting) { if (!v._held) v.play().catch(() => {}); } else if (!v.paused) v.pause();
  }), { threshold: 0.25 });
  films.forEach((v) => {
    if (v.closest('.cov')) return; // covers are looked after above
    if (thrifty) { v.controls = true; return; }
    io.observe(v);
    // A click holds the film, another one lets it go on
    v.addEventListener('click', () => { v._held = !v.paused; if (v.paused) v.play(); else v.pause(); });
  });
}

// ---------- step by step ----------
$$('.b-walk').forEach((w) => {
  const pics = $$('.walk-m', w), steps = $$('.walk-s', w);
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; const i = steps.indexOf(e.target); steps.forEach((s, k) => s.classList.toggle('on', k === i)); pics.forEach((p, k) => p.classList.toggle('on', k === i)); }), { rootMargin: '-48% 0px -48% 0px' });
  steps.forEach((s) => io.observe(s));
});

// ---------- the edge between two pictures ----------
$$('.b-wipe input').forEach((i) => i.addEventListener('input', () => i.parentElement.style.setProperty('--x', i.value + '%')));

// ---------- frames that load when asked ----------
$$('[data-embed]').forEach((f) => f.querySelector('.embed-go').addEventListener('click', () => {
  const i = Object.assign(document.createElement('iframe'), { src: f.dataset.embed, allow: 'fullscreen; autoplay; gamepad; accelerometer; gyroscope', title: f.querySelector('.m').getAttribute('aria-label') || f.querySelector('.m').alt || '' });
  f.textContent = ''; f.append(i); i.focus();
}));

// ---------- the cover becomes the page, and the page the cover again ----------
const slug = (u) => (new URL(u).pathname.match(/^\/projects\/([\w-]+)/) || [])[1];
const mark = (el, vt) => { if (!el) return; el.style.viewTransitionName = 'cover'; const off = () => { el.style.viewTransitionName = ''; }; vt.finished.then(off, off); };
const inView = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
addEventListener('pageswap', (e) => { const to = e.viewTransition && e.activation?.entry?.url && slug(e.activation.entry.url); if (!to) { const t = document.querySelector('.top'); if (e.viewTransition && t && inView(t)) mark(t, e.viewTransition); return; } mark($$(`.cov[data-slug="${to}"]`).find(inView), e.viewTransition); });
addEventListener('pagereveal', (e) => {
  if (!e.viewTransition) return; const from = navigation.activation?.from?.url; const top = document.querySelector('.top');
  if (top) return mark(top, e.viewTransition); const s = from && slug(from); if (s) mark($$(`.cov[data-slug="${s}"]`).find(inView), e.viewTransition);
});
