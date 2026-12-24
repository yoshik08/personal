// Shared by all pages: titles that fill their line, covers that trade width, films that play while somebody looks,
// the step-by-step pictures, and the cover that turns into the page behind it.
import { Living, setTitle } from './type.js';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const thrifty = reduce || navigator.connection?.saveData;
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const hero = document.querySelector('.hero');
if (hero) import('./room.js').then((m) => m.room(hero));

// ---------- covers ----------
/** Everything on a cover follows from its width and height. */
function layout(cov, w, h) {
  const pad = cov.closest('.next') ? parseFloat(getComputedStyle(document.documentElement).fontSize) && Math.max(16, innerWidth * 0.022) : Math.round(Math.min(20, Math.max(12, h * 0.038)));
  const t = h * 0.4;
  cov.style.setProperty('--pad', pad + 'px');
  cov.style.setProperty('--t', (pad + t + h * 0.045).toFixed(1) + 'px');
  setTitle(cov.firstElementChild, w - 2 * pad, t);
  cov.classList.add('fit');
}
const solo = new ResizeObserver((es) => es.forEach((e) => layout(e.target, e.contentRect.width, e.contentRect.height)));

class Trade {
  constructor(line) {
    this.line = line; this.cells = [...line.children];
    this.base = this.cells.map((c) => +(c.dataset.grow || 1)); this.at = [...this.base]; this.v = this.base.map(() => 0); this.pick = -1; this.raf = 0;
    this.covs = this.cells.map((c) => c.querySelector('.cov'));
    this.cells.forEach((c, i) => {
      c.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') this.choose(i); });
      c.addEventListener('focusin', () => { if (c.querySelector(':focus-visible')) this.choose(i); });
    });
    line.addEventListener('pointerleave', () => this.choose(-1));
    line.addEventListener('focusout', (e) => { if (!line.contains(e.relatedTarget)) this.choose(-1); });
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(line);
  }
  stop() { this.ro.disconnect(); cancelAnimationFrame(this.raf); }
  size() {
    const cs = getComputedStyle(this.line);
    this.stack = cs.flexDirection === 'column' || cs.display === 'grid'; this.W = this.line.clientWidth; this.gap = parseFloat(cs.columnGap) || 0;
    this.line.classList.toggle('run', !this.stack);
    if (!this.covs[0]) { // pictures: the tallest one sets the height of the line
      if (!this.stack) { const n = this.cells.length, w = (this.W - this.gap * (n - 1)) / n; const m = this.cells.map((c) => { const x = c.querySelector('.m'); return +x.getAttribute('height') / +x.getAttribute('width'); }); this.line.style.setProperty('--row-h', Math.round(Math.max(...m.map((r) => Math.min(r, this.line.classList.contains('tall') ? 2 : 1.1) * w))) + 'px'); }
    } else this.H = this.covs[0].clientHeight;
    this.draw();
  }
  choose(i) { if (i === this.pick || this.stack) return; this.pick = i; if (!this.raf) { this.t = 0; this.raf = requestAnimationFrame((t) => this.run(t)); } }
  run(t) {
    const dt = this.t ? Math.min(0.04, (t - this.t) / 1000) : 0.016; this.t = t; let still = true;
    const k = reduce ? 80 : 13, n = this.cells.length;
    this.at.forEach((a, i) => {
      const goal = this.pick < 0 ? this.base[i] : i === this.pick ? Math.max(...this.base) * (n > 3 ? 2 : 1.6) : this.base[i] * 0.86;
      this.v[i] += ((goal - a) * k * k - 2 * k * this.v[i]) * dt; this.at[i] += this.v[i] * dt;
      if (Math.abs(goal - this.at[i]) > 0.002 || Math.abs(this.v[i]) > 0.01) still = false;
    });
    this.draw();
    this.raf = still ? 0 : requestAnimationFrame((q) => this.run(q));
  }
  draw() {
    const sum = this.at.reduce((a, b) => a + b, 0), free = this.W - this.gap * (this.cells.length - 1);
    this.cells.forEach((c, i) => {
      const w = this.stack ? this.W : (this.at[i] / sum) * free;
      c.style.width = this.stack ? '' : w.toFixed(2) + 'px';
      if (this.covs[i]) layout(this.covs[i], w, this.H);
    });
  }
}
let trades = $$('.trade').map((l) => new Trade(l));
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
      let q = n === 1 ? 1 : r % 2 ? n - 1 : n; const left = show.length - i; if (left <= n) q = left; else if (left - q === 1) q -= 1;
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
  const line = new Living(el, el.dataset.living, { gain: el.closest('.top') ? 1.1 : 1.3 });
  const area = el.closest('.top-t, .more, .foot-mail') || el;
  const ro = new ResizeObserver(() => { const w = el.clientWidth, h = el.clientHeight; el.style.fontSize = h + 'px'; line.size(w, h); });
  ro.observe(el);
  if (!reduce) line.follow(area);
});

// ---------- films ----------
const films = $$('video.m');
if (films.length) {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target;
    if (e.isIntersecting) { if (!v._held) v.play().catch(() => {}); } else if (!v.paused) v.pause();
  }), { threshold: 0.25 });
  films.forEach((v) => {
    if (thrifty) { if (!v.closest('.cov')) v.controls = true; return; }
    io.observe(v);
    if (v.closest('.cov')) return;
    // A click holds the film, another one lets it go on
    v.addEventListener('click', () => { v._held = !v.paused; if (v.paused) v.play(); else v.pause(); });
  });
}
if (thrifty && !reduce) films.forEach((v) => v.closest('.cov')?.addEventListener('pointerenter', () => v.play().catch(() => {})));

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
const mark = (el, vt) => { if (!el) return; el.style.viewTransitionName = 'cover'; vt.finished.finally(() => { el.style.viewTransitionName = ''; }); };
const inView = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
addEventListener('pageswap', (e) => { const to = e.viewTransition && e.activation?.entry?.url && slug(e.activation.entry.url); if (!to) { const t = document.querySelector('.top'); if (e.viewTransition && t && inView(t)) mark(t, e.viewTransition); return; } mark($$(`.cov[data-slug="${to}"]`).find(inView), e.viewTransition); });
addEventListener('pagereveal', (e) => {
  if (!e.viewTransition) return; const from = navigation.activation?.from?.url; const top = document.querySelector('.top');
  if (top) return mark(top, e.viewTransition); const s = from && slug(from); if (s) mark($$(`.cov[data-slug="${s}"]`).find(inView), e.viewTransition);
});
