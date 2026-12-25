// Shared by all pages: the sentence that reads itself, films, the filter, and the small things on project pages.
// Films never change size, and the front page never plays more than one: that is what keeps it light.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const thrifty = reduce || navigator.connection?.saveData;
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const small = matchMedia('(max-width: 860px)').matches;
const play = (v) => { v.play().catch(() => {}); };

// ---------- the sentence: what has been read is white, what is being read has its colour and its film ----------
const say = document.querySelector('.say');
if (say) {
  const words = $$('.say-t a', say), shots = $$('.shot', say), name = say.querySelector('.say-c b'), line = say.querySelector('.say-c span'), btn = say.querySelector('.say-c button');
  const about = words.map((w) => { const c = document.querySelector(`.grid a[href="${w.getAttribute('href')}"]`); return [c.querySelector('h2').textContent, c.querySelector('p').textContent]; });
  const HOLD = 5200; let at = -1, timer = 0, held = reduce, over = false, seen = true;
  const show = (i) => {
    if (i !== at) {
      shots[at]?.classList.remove('on'); $$('video', shots[at] || say.querySelector('.say-c')).forEach((v) => v.pause()); at = i; shots[i].classList.add('on');
      words.forEach((w, k) => { w.classList.toggle('read', k < i); w.classList.toggle('on', k === i); }); [name.textContent, line.textContent] = about[i];
      $$('video', shots[(i + 1) % shots.length]).forEach((v) => { if (!thrifty) v.preload = 'auto'; });
    }
    if (!thrifty && seen) $$('video', shots[i]).forEach(play);
    clearTimeout(timer); if (!held && !over && seen) timer = setTimeout(() => show((at + 1) % words.length), HOLD);
  };
  words.forEach((w, i) => { w.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { over = true; show(i); } }); w.addEventListener('focus', () => { over = true; show(i); }); w.addEventListener('blur', () => { over = false; show(at); }); });
  say.querySelector('.say-t').addEventListener('pointerleave', () => { over = false; show(at); });
  btn.hidden = reduce; btn.addEventListener('click', () => { held = !held; btn.textContent = held ? 'Go on' : 'Pause'; show(at); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) show(Math.max(0, at)); else { clearTimeout(timer); $$('video', say).forEach((v) => v.pause()); } }, { threshold: 0.2 }).observe(say);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); else show(Math.max(0, at)); });
}

// ---------- cards: the film runs while you point at it; on a touch screen, the one nearest the middle runs ----------
const cards = $$('.card');
if (cards.length && !thrifty) {
  let now = null; const run = (c) => { if (c === now) return; if (now) $$('video', now).forEach((v) => v.pause()); now = c; if (c) $$('video', c).forEach(play); };
  if (matchMedia('(hover: hover)').matches) cards.forEach((c) => { c.addEventListener('pointerenter', () => run(c)); c.addEventListener('pointerleave', () => run(null)); c.addEventListener('focusin', () => run(c)); });
  else { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) run(e.target); else if (e.target === now) run(null); }), { rootMargin: '-45% 0px -45% 0px' }); cards.forEach((c) => io.observe(c)); }
}
const btns = $$('.filter button');
if (btns.length) {
  const choose = (k) => { btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === k))); cards.forEach((c) => { c.hidden = !!k && !c.dataset.on.split('|').includes(k); }); };
  btns.forEach((b) => b.addEventListener('click', () => { choose(b.dataset.k); history.replaceState(null, '', b.dataset.k ? '#' + encodeURIComponent(b.dataset.k) : location.pathname); }));
  const want = decodeURIComponent(location.hash.slice(1)); if (btns.some((b) => b.dataset.k === want)) choose(want);
}

// ---------- films on a project page run while they are in view; a click holds one ----------
const films = $$('video.m').filter((v) => !v.closest('.card, .shot'));
if (small) films.forEach((v) => { if (v.dataset.m) { v.poster = v.dataset.mp; v.src = v.dataset.m; } });
if (thrifty) films.forEach((v) => { v.controls = true; });
else {
  const io = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting: on }) => { if (!on) v.pause(); else if (!v._held) play(v); }), { threshold: 0.35 });
  films.forEach((v) => { io.observe(v); v.addEventListener('click', () => { v._held = !v.paused; if (v.paused) play(v); else v.pause(); }); });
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

// ---------- a card's picture becomes the head of its page, and back ----------
const slug = (u) => (new URL(u).pathname.match(/^\/projects\/([\w-]+)/) || [])[1];
const mark = (el, vt) => { if (!el) return; el.style.viewTransitionName = 'cover'; const off = () => { el.style.viewTransitionName = ''; }; vt.finished.then(off, off); };
const inView = (el) => { const r = el.getBoundingClientRect(); return r.height > 0 && r.bottom > 0 && r.top < innerHeight; };
const pic = (s) => $$(`.pic[data-slug="${s}"]`).find(inView), head = () => { const m = document.querySelector('.top .mat'); return m && inView(m) ? m : null; };
addEventListener('pageswap', (e) => { const to = e.viewTransition && e.activation?.entry?.url; if (to) mark((slug(to) && pic(slug(to))) || head(), e.viewTransition); });
addEventListener('pagereveal', (e) => { if (!e.viewTransition) return; const from = navigation.activation?.from?.url; mark(head() || (from && slug(from) && pic(slug(from))), e.viewTransition); });
