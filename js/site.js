// Shared by all pages: titles that fill their line, covers that trade width, films that play while somebody looks,
// the step-by-step pictures, and the cover that turns into the page behind it.
import { Living, setCover } from './type.js';
import './feel.js';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const thrifty = reduce || navigator.connection?.saveData;
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const hero = document.querySelector('.hero');
if (hero) import('./room.js').then((m) => m.room(hero));

// ---------- covers ----------
const solo = new ResizeObserver((es) => es.forEach((e) => setCover(e.target, e.contentRect.width, e.contentRect.height, Math.max(18, innerWidth * 0.022))));

/** Covers in one line trade width. The new places are written down once; the browser's compositor moves everything there in step
 *  with the screen (site.css: .run). Every cover is as wide as it can get from the start and only slides and shows more or less
 *  of itself: the outside slides left and cuts, the inside slides back by as much. No layout, no paint, no script per picture. */
function wallOrRows() { return $$('.trade').filter((l) => l.querySelector('.cov')).map((l) => new Trade(l)); }
class Trade {
  constructor(line) {
    this.line = line; this.cells = [...line.children]; this.covs = this.cells.map((c) => c.querySelector('.cov')); this.notes = this.cells.map((c) => c.querySelector('.cov-l')); this.ins = this.covs.map((c) => c.firstElementChild);
    const part = (cls) => Object.assign(document.createElement('i'), { className: cls });
    this.covs.forEach((c, i) => { c.querySelector('.edge') || c.appendChild(part('edge')); this.ins[i].querySelector('.shine') || this.ins[i].appendChild(part('shine')); }); line.append(this.glow = part('spill-c')); // the light a picked cover throws
    this.lamp = this.ins.map((c) => c.querySelector('.shine')); this.near = this.ins.map((c) => c.querySelector('.win, .ph')); this.far = this.ins.map((c) => c.querySelector('.ti')); this.side = this.covs.map((c) => c.querySelector('.edge'));
    const n = this.cells.length; this.base = this.cells.map((c) => +(c.dataset.grow || 1)); this.pick = -1;
    this.goals = (p) => this.base.map((b, i) => (p < 0 ? b : i === p ? Math.max(...this.base) * (n > 3 ? 1.75 : 1.5) : b * 0.9));
    this.cells.forEach((c, i) => {
      c.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') this.choose(i); });
      c.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !reduce && !this.stack && i === this.pick) this.lean(i, e); });
      c.addEventListener('focusin', () => { if (c.querySelector(':focus-visible')) this.choose(i); });
    });
    line.addEventListener('pointerleave', () => this.choose(-1));
    line.addEventListener('focusout', (e) => { if (!line.contains(e.relatedTarget)) this.choose(-1); });
    this.ro = new ResizeObserver(() => { if (line.clientWidth !== this.W || this.covs[0].clientHeight !== this.H) this.size(); }); this.ro.observe(line);
    this.io = new IntersectionObserver(([e]) => line.classList.toggle('near', e.isIntersecting), { rootMargin: '200px 0px' }); this.io.observe(line);
  }
  stop() { this.ro.disconnect(); this.io.disconnect(); }
  widths(at) { const sum = at.reduce((a, b) => a + b, 0), free = this.W - this.gap * (this.cells.length - 1); return at.map((a) => (a / sum) * free); }
  size() {
    const cs = getComputedStyle(this.line); this.line.classList.add('still');
    this.stack = cs.flexDirection === 'column'; this.W = this.line.clientWidth; this.gap = parseFloat(cs.columnGap) || 0; this.H = this.covs[0].clientHeight; this.line.classList.toggle('run', !this.stack);
    const all = this.cells.map((_, p) => this.widths(this.goals(p))); this.rest = this.widths(this.base); this.max = this.rest.map((_, i) => Math.ceil(all[i][i]) + 1);
    let x = 0; this.home = this.rest.map((w) => { const q = x; x += w + this.gap; return q; });
    this.cells.forEach((c, i) => {
      const m = this.stack ? this.W : this.max[i], low = this.stack ? m : Math.min(...all.map((a) => a[i]));
      c.style.width = this.stack ? '' : this.rest[i].toFixed(2) + 'px'; this.covs[i].style.width = this.stack ? '' : m + 'px'; if (this.notes[i]) this.notes[i].style.width = this.stack ? '' : low.toFixed(0) + 'px';
      setCover(this.covs[i], m, this.H, undefined, low); if (this.stack) [this.covs[i], this.ins[i], this.notes[i]].forEach((e) => { if (e) e.style.transform = ''; });
    });
    if (!this.stack) this.place(); requestAnimationFrame(() => requestAnimationFrame(() => this.line.classList.remove('still')));
  }
  /** Where the pointer is once a page has closed: a page that comes back is not told that it left. */
  wake() { clearTimeout(this.later); this.later = setTimeout(() => { if (window.dot?.on) return this.wake(); const now = () => this.choose(this.cells.findIndex((c) => c.matches(':hover'))); now(); addEventListener('pointermove', now, { once: true }); }, 120); }
  choose(i) {
    if (window.dot?.on) return this.wake(); // a page is opening out of a cover, or closing into it
    if (i === this.pick || this.stack || !this.home) return; const was = this.pick; this.pick = i;
    if (was >= 0) { const c = this.cells[was]; c.classList.remove('pick'); c.style.rotate = this.near[was].style.translate = this.far[was].style.translate = this.side[was].style.translate = ''; this.was = ''; } if (i >= 0) this.cells[i].classList.add('pick');
    this.place(); look(i >= 0 ? this.cells[i] : null);
  }
  place() {
    let x = 0; this.widths(this.goals(this.pick)).forEach((w, i) => {
      const dx = x - this.home[i], cut = this.max[i] - w; if (i === this.pick) { const g = this.glow.style; g.height = this.H + 'px'; g.transform = `translate(${x.toFixed(1)}px, 26px) scaleX(${(w / 100).toFixed(4)})`; g.setProperty('--g', getComputedStyle(this.cells[i]).getPropertyValue('--c')); } x += w + this.gap;
      this.covs[i].style.transform = `translate3d(${(dx - cut).toFixed(2)}px,0,0)`; this.ins[i].style.transform = `translate3d(${cut.toFixed(2)}px,0,0)`; if (this.notes[i]) this.notes[i].style.transform = `translate3d(${dx.toFixed(2)}px,0,0)`;
    });
  }
  /** The picked cover leans towards the pointer, in small steps that the compositor joins up. Its window comes nearer than its title does, and a lamp goes along. */
  lean(i, e) {
    if (window.dot?.on || !this.home) return;
    const q = (v) => Math.round(Math.max(-1, Math.min(1, v)) * 16) / 16, r = this.line.getBoundingClientRect(), w = this.widths(this.goals(i))[i];
    const x = q((e.clientX - r.left - this.home[i]) / w * 2 - 1), y = q((e.clientY - r.top) / this.H * 2 - 1), k = x + '|' + y; if (k === this.was) return; this.was = k;
    this.near[i].style.translate = `${(x * 5).toFixed(1)}px ${(y * 4).toFixed(1)}px`; this.side[i].style.translate = `0 ${(y * 4).toFixed(1)}px`; this.far[i].style.translate = `${(x * -2.5).toFixed(1)}px ${(y * -2).toFixed(1)}px`; this.lamp[i].style.translate = `${((x + 1) / 2 * w).toFixed(0)}px ${((y + 1) / 2 * this.H).toFixed(0)}px`;
    this.cells[i].style.rotate = x || y ? `${(-y * 0.8).toFixed(3)} ${x.toFixed(3)} 0 ${(Math.hypot(x, y) * 2.6).toFixed(2)}deg` : '';
  }
}

// ---------- one film at a time: the cover somebody points at, otherwise the one nearest the middle of the window ----------
const inSight = new Set(); let running = null, held = null, lookAt = 0;
function run(cell) { if (cell === running) return; if (running) $$('video', running).forEach((v) => v.pause()); running = cell; if (cell && !thrifty) $$('video', cell).forEach((v) => v.play().catch(() => {})); }
function nearest() { let best = null, d = 1e9; inSight.forEach((c) => { const r = c.getBoundingClientRect(), q = Math.abs(r.top + r.height / 2 - innerHeight / 2) + r.left * 0.02; if (q < d) { d = q; best = c; } }); return best; }
// a film starts once the cover has arrived, so that starting it never gets in the way of the movement
function look(cell) { held = cell; clearTimeout(lookAt); lookAt = setTimeout(() => run(cell || nearest()), cell === running ? 0 : cell ? 380 : 700); }
const sight = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? inSight.add(e.target) : inSight.delete(e.target))); if (!held) { clearTimeout(lookAt); lookAt = setTimeout(() => run(nearest()), 260); } }, { threshold: 0.55 });
$$('.cell').forEach((c) => sight.observe(c)); $$('.next').forEach((c) => sight.observe(c));

let trades = wallOrRows();
addEventListener('pageshow', (e) => { if (e.persisted) trades.forEach((t) => t.wake()); });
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
  const choose = (k) => { kind = k; press(k); build(true); }, press = (k) => btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
  /** Covers that stay glide to their new places, the others leave and come. */
  let turn = 0;
  async function sift(k) {
    const my = ++turn, seen = (c) => { const r = c.getBoundingClientRect(); return r.bottom > -200 && r.top < innerHeight + 200; }; press(k); const stays = (c) => !k || c.dataset.on.split('|').includes(k), on = cells.filter((c) => c.isConnected && seen(c));
    await Promise.all(on.filter((c) => !stays(c)).map((c) => c.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale: 0.93 }], { duration: 150, easing: 'ease-in', fill: 'forwards' }).finished)).catch(() => {}); if (my !== turn) return;
    const was = new Map(on.filter(stays).map((c) => [c, c.getBoundingClientRect()])); cells.forEach((c) => c.getAnimations().forEach((x) => { if (x.timeline === document.timeline) x.cancel(); })); kind = k; build(true); trades.forEach((t) => t.size());
    cells.filter((c) => c.isConnected && (was.has(c) || seen(c))).forEach((c, i) => { const o = was.get(c), r = c.getBoundingClientRect();
      c.animate(o ? [{ translate: `${(o.left + o.width / 2 - r.left - r.width / 2).toFixed(1)}px ${(o.top - r.top).toFixed(1)}px` }, { translate: '0 0' }] : [{ opacity: 0, translate: '0 60px', scale: 0.94 }, { opacity: 1, translate: '0 0', scale: 1 }], { duration: 640, delay: Math.min(i, 8) * 22, easing: 'cubic-bezier(.2, .9, .2, 1)', fill: 'backwards' }); });
  }
  btns.forEach((b) => b.addEventListener('click', () => { history.replaceState(null, '', b.dataset.k ? '#' + encodeURIComponent(b.dataset.k) : location.pathname); if (reduce) choose(b.dataset.k); else sift(b.dataset.k); }));
  const want = decodeURIComponent(location.hash.slice(1)); if (btns.some((b) => b.dataset.k === want)) choose(want);
}

// ---------- lines that give way to the pointer ----------
$$('.living').forEach((el) => {
  const line = new Living(el, el.dataset.living, { gain: 1.3 }); if (!reduce && el.closest('.top')) line.rise();
  const ro = new ResizeObserver(() => { const w = el.clientWidth, h = el.clientHeight; el.style.fontSize = h + 'px'; line.size(w, h); requestAnimationFrame(() => window.dot?.set()); });
  ro.observe(el);
});

// ---------- pictures come into focus out of their previews ----------
const small = matchMedia('(max-width: 860px)').matches;
$$('.m').forEach((m) => {
  const film = m.tagName === 'VIDEO', i = film ? new Image() : m, poster = film && (small && m.dataset.mp || m.poster), sharp = () => { if (film && i.naturalWidth) m.style.setProperty('--pre', `url("${poster}")`); }, /* behind a film that is still fetching its first picture */ come = () => { sharp(); if (!m.classList.contains('blank')) return; m.classList.remove('blank'); if (!reduce) m.classList.add('come'); };
  if (film ? !poster : m.complete) return; if (film) { i.src = poster; if (i.complete) return sharp(); m.addEventListener('playing', come, { once: true }); }
  m.classList.add('blank'); i.addEventListener('load', come, { once: true }); i.addEventListener('error', come, { once: true });
});

// ---------- a film lights the wall it hangs on: the same picture, 24 pixels wide, far out of focus behind it ----------
if (!thrifty) $$('.b-film > .frame, .b-row > figure > .frame, .walk-stack').forEach((f) => {
  const c = Object.assign(document.createElement('canvas'), { width: 24, height: 15, className: 'glow' }), g = c.getContext('2d'), host = f.parentElement; c.setAttribute('aria-hidden', 'true'); host.prepend(c); let n = 0;
  const put = (m, k = 1) => { g.globalAlpha = k; try { g.drawImage(m, 0, 0, 24, 15); } catch {} }, of = (m) => f.classList.contains('walk-stack') ? m.closest('.walk-m').classList.contains('on') : true;
  new ResizeObserver(() => { c.style.cssText = `left:${f.offsetLeft}px;top:${f.offsetTop}px;width:${f.offsetWidth}px;height:${f.offsetHeight}px`; }).observe(f);
  $$('.m', f).forEach((m, i) => {
    if (m.tagName === 'IMG') { const once = () => { if (!i || of(m)) put(m); }; if (m.complete && m.naturalWidth) once(); else m.addEventListener('load', once, { once: true }); } else { const p = new Image(); p.onload = () => { if (!i) put(p); }; p.src = small && m.dataset.mp || m.poster; }
    // every third picture is mixed into the ones before, so the light swells instead of flickering
    if (m.requestVideoFrameCallback) { const on = () => { if (n++ % 3 === 0 && of(m)) put(m, 0.22); m.requestVideoFrameCallback(on); }; m.requestVideoFrameCallback(on); }
  });
  if (f.classList.contains('walk-stack')) new MutationObserver(() => { const m = f.querySelector('.walk-m.on .m'); let k = 0; const mix = () => { put(m, 0.14); if (++k < 26) requestAnimationFrame(mix); }; if (m) mix(); }).observe(f, { subtree: true, attributeFilter: ['class'] });
});

// ---------- films ----------
const films = $$('video.m');
if (small) films.forEach((v) => { if (v.dataset.m) { v.poster = v.dataset.mp; v.src = v.dataset.m; } });
if (films.length) {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target;
    v._seen = e.isIntersecting; if (v._seen) (window.dot?.on ? window.dot.over : Promise.resolve()).then(() => { if (v._seen && !v._held) v.play().catch(() => {}); }); else if (!v.paused) v.pause(); // not while the page is still growing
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
  // the picture and the button stay until the page in the frame has come
  f.classList.add('wait'); f.append(i); new MutationObserver((_, o) => { if (!i.isConnected) { f.classList.remove('wait'); o.disconnect(); } }).observe(f, { childList: true }); // closed again before it came
  const there = () => { if (!i.isConnected || !f.classList.contains('wait')) return; i.style.opacity = 1; setTimeout(() => { if (!i.isConnected) return; [...f.children].forEach((x) => x !== i && x.remove()); /* the frame itself is not moved: that would load it again */ f.classList.remove('wait'); i.focus(); }, reduce ? 0 : 720); }; i.addEventListener('load', there, { once: true }); setTimeout(there, 12000);
}));
