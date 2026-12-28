// How a project opens. A name under "what they are made with" closes to a dot, and the page grows out of that dot; a cover (or an opened letter) is a door:
// it grows until it is the page, its title and its window going to their places. Going back, the page closes into what it came from.
// Every other way from page to page: the old page steps back into the dark and the new one comes up from below; going back it is the other way round.
// What both pages have (the links at the top, the name) stays and moves to its new place; the dare grows into the wall of words of /type.
// Inline in the head, because `pagereveal` comes before any module has run. The browser holds a picture of the old page and shows the new one live
// (a view transition between documents). The way is worked out once; then the compositor moves everything by transform and opacity, nothing else.
(() => {
  const FOLD = 300, OPEN = 1600, REST = 450, CLOSE = 850, DOOR = 820, SHUT = 640; // milliseconds. OPEN: how slowly the page grows. REST: until the window in it has settled, too
  const root = document.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)'), able = 'onpagereveal' in window;
  const slug = (u) => (u && new URL(u, location.href).pathname.match(/^\/projects\/([\w-]+)/) || [])[1];
  /** How each project's page was opened, and (under "back") what is just now closing. */
  const note = (k, v) => { try { k = 'dot:' + k; if (v === undefined) return JSON.parse(sessionStorage.getItem(k)); if (v) sessionStorage.setItem(k, JSON.stringify(v)); else sessionStorage.removeItem(k); } catch {} return null; };
  const names = () => [...document.querySelectorAll('.tech dd a')], sees = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  const dot = window.dot = { on: false, over: Promise.resolve() }; // site.js looks at these, and calls dot.set() once the title has its letters
  const set = new Promise((r) => { dot.set = r; });
  let going = null, door = null, timer = 0;

  const clamp = (v) => Math.max(0, Math.min(1, v)), soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;

  // ---------- the name and the dot ----------
  /** The name closes to a dot (or opens again): its two ends run into the middle, where a round dot is waiting. */
  function fold(a, open) {
    if (!a.querySelector('i')) a.prepend(document.createElement('i'), document.createElement('i'));
    const [ends, seed] = a.querySelectorAll('i'), k = a.offsetHeight / 14; a.classList.add('dot');
    const go = (el, at) => el.animate(Array.from({ length: 31 }, (_, i) => at(i / 30)), { duration: open ? 440 : FOLD, fill: 'both', direction: open ? 'reverse' : 'normal' });
    go(a.querySelector('span'), (t) => ({ opacity: 1 - soft(0, 0.24, t) }));
    go(ends, (t) => ({ transform: `scale(${(1 - soft(0, 0.8, t)).toFixed(4)}, ${mix(1, 0.2, soft(0, 0.6, t)).toFixed(4)})` }));
    return go(seed, (t) => ({ transform: `scale(${(t < 0.86 ? mix(k * 0.9, 0.8, soft(0.3, 0.86, t)) : mix(0.8, 1, soft(0.86, 1, t))).toFixed(4)})` })).finished;
  }
  function plain(a) { clearTimeout(timer); going = null; if (!a?.classList.contains('dot')) return; a.style.cssText += ';transition:none;background:var(--c)'; a.classList.remove('dot'); a.querySelectorAll('i').forEach((e) => a.removeChild(e)); a.querySelector('span').getAnimations().forEach((x) => x.cancel()); void a.offsetWidth; a.style.transition = a.style.background = ''; }

  addEventListener('click', (e) => {
    const a = e.target.closest?.('.tech dd a'); if (!a || reduce.matches || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); if (going) { if (going === a) return; plain(going); } going = a;
    note(slug(a.href), { kind: 'dot', p: location.pathname, i: names().indexOf(a), at: Date.now(), ...spot(a) }); door = null;
    fold(a).then(() => {
      if (going !== a) return; const seed = a.querySelectorAll('i')[1];
      if (!able) return burst(a, seed); // no transitions between documents here: the ball alone, in the colour the page begins with
      location.href = a.href;
      seed.animate([{ transform: 'none' }, { transform: 'scale(1.45)' }], { duration: 460, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' }); // it breathes for as long as the page takes
      timer = setTimeout(() => { plain(a); note(slug(a.href), null); }, 9000);
    }, () => {});
  });

  // ---------- the way from the dot to the page ----------
  const bez = (a, b, c, d) => (x) => { let t = x; for (let i = 0; i < 9; i++) { const u = 1 - t, g = 3 * u * u * a + 6 * u * t * (c - a) + 3 * t * t * (1 - c); if (g < 1e-5) break; t -= (3 * u * u * t * a + 3 * u * t * t * c + t * t * t - x) / g; } const u = 1 - t; return 3 * u * u * t * b + 3 * u * t * t * d + t * t * t; };
  const upTo = (u) => u / (1 + u ** 5) ** 0.2; // grows with u and comes softly to rest at 1
  /** Everything follows from one number, the width of the ball. It starts at the dot and ends past the corners of the window, and on its way to the
   *  middle it never leaves the spot it came from. The page sits in the ball, a little larger than it, until it has its own size; the name fills the
   *  ball until it has its own, then goes to its place. */
  function way(W, H, from, name) {
    const far = Math.hypot(W, H) * 1.2, near = Math.min(W, H), P = 0.4, a = from.d ** P, b = far ** P, page = (d) => upTo(d / near / 0.7) / upTo(far / near / 0.7), off = Math.hypot(W / 2 - from.x, H / 2 - from.y) || 1, lean = (d) => upTo((d - from.d) / 4 / off) / upTo((far - from.d) / 4 / off);
    const big = (d) => upTo(0.8 * d / Math.hypot(name.w, name.h)) / upTo(0.8 * far / Math.hypot(name.w, name.h));
    /** How far towards its place (1) the name may be with every letter still inside the ball, joined softly to how far it would like to be. */
    const gone = (d, x, y) => {
      const s = big(d), X = Math.abs(name.x - x), Y = Math.abs(name.y - y), w = s * name.w / 2, h = s * name.h / 2, A = X * X + Y * Y || 1, B = X * w + Y * h, C = w * w + h * h - (d * 0.48) ** 2;
      const may = Math.max(0, (Math.sqrt(Math.max(0, B * B - A * C)) - B) / A), want = soft(near * 0.6, far * 0.8, d); return may && want ? want / (1 + (want / may) ** 6) ** (1 / 6) : 0;
    }, all = name && gone(far, W / 2, H / 2);
    return (u) => {
      const d = (a + (b - a) * u) ** (1 / P), z = page(d), q = lean(d), x = mix(from.x, W / 2, q), y = mix(from.y, H / 2, q), r = name && gone(d, x, y) / all;
      return { d, k: d / far, z, x, y, n: name && { s: big(d), x: mix(x, name.x, r), y: mix(y, name.y, r) } };
    };
  }
  const spot = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, w: r.width, h: r.height, x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  /** Where the browser put a part of the transition; `else_` for one that does not tell. */
  const place = (name, else_) => { const s = getComputedStyle(root, `::view-transition-group(${name})`), w = parseFloat(s.width), h = parseFloat(s.height); if (!(w > 0) || s.transform === 'none') return { k: 1, ...else_ }; const m = new DOMMatrix(s.transform); return { w, h, k: m.a, left: m.e, top: m.f, x: m.e + w / 2, y: m.f + h / 2 }; };

  /** The window without its scroll bar, its height, and how wide the browser's pictures of it are. */
  const view = () => { const s = getComputedStyle(root, '::view-transition'), V = parseFloat(s.width) || innerWidth, bar = innerWidth - root.clientWidth; return [root.clientWidth, parseFloat(s.height) || innerHeight, bar && V < innerWidth ? innerWidth : V]; };

  /** Runs the way, forwards (the page opens) or back (it closes). */
  function run(back, ink, m) {
    const [W, H, V] = view(), from = place('dot', { x: m.x, y: m.y, w: 14 }); from.d = from.w * from.k;
    let name = null; const g = ink && place('name', ink.box); // ink: where the letters are inside the title's box
    if (ink) name = { x: g.left + ink.x, y: g.top + ink.y, w: ink.w, h: ink.h };
    const at = way(W, H, from, name), D = Math.ceil(Math.hypot(W, H) * 1.2), L = Math.round((D - W) / 2), T = Math.round((D - H) / 2), ease = back ? bez(0.4, 0, 0.7, 0.8) : bez(0.3, 0, 0.4, 1);
    for (const [k, v] of Object.entries({ d: D, l: L, t: T, w: V, h: H, v: W })) root.style.setProperty('--dot-' + k, v + 'px');
    const N = 90, ball = [], page = [], title = [], home = [];
    for (let i = 0; i <= N; i++) {
      const e = ease(i / N), p = at(back ? 1 - e : e), s = mix(1, 1.3, soft(0, near(W, H), p.d));
      ball.push({ transform: `translate(${(p.x - W / 2 - L).toFixed(2)}px, ${(p.y - H / 2 - T).toFixed(2)}px) scale(${p.k.toFixed(5)})` });
      page.push({ transform: `scale(${(p.z / p.k).toFixed(5)})`, opacity: back ? soft(near(W, H) * 1.3, Math.hypot(W, H) * 1.05, p.d).toFixed(3) : 1 });
      home.push({ transform: `translate(${((1 - s) * (from.x - V / 2)).toFixed(2)}px, ${((1 - s) * (from.y - H / 2)).toFixed(2)}px) scale(${s.toFixed(4)})`, opacity: (1 - soft(near(W, H) * 0.1, near(W, H) * 1.05, p.d)).toFixed(3) });
      if (name) title.push({ transform: `translate(${(p.n.x - g.w / 2 - p.n.s * (ink.x - g.w / 2)).toFixed(2)}px, ${(p.n.y - g.h / 2 - p.n.s * (ink.y - g.h / 2)).toFixed(2)}px) scale(${p.n.s.toFixed(5)})`, opacity: soft(18, 60, p.d).toFixed(3) });
    }
    const o = { duration: back ? CLOSE : OPEN, fill: 'both' }, move = (what, frames) => root.animate(frames, { ...o, pseudoElement: `::view-transition-${what}` });
    move('group(page)', ball); move((back ? 'old' : 'new') + '(page)', page); move('group(root)', home); if (name) move('group(name)', title);
    if (!back) root.animate([{ opacity: 1 }, { opacity: 1 }], { duration: OPEN + REST, pseudoElement: '::view-transition-image-pair(root)' }); // the browser swaps in the page itself once nothing moves any more
  }
  const near = (W, H) => Math.min(W, H);

  /** Where the letters of the title are, inside its own box. */
  function ink() {
    const t = document.querySelector('.top-t'); if (!t || !sees(t)) return null; const o = t.getBoundingClientRect(), l = [...t.querySelectorAll('.lt')].map((e) => e.getBoundingClientRect()).filter((r) => r.width); if (!l.length) return null;
    const x0 = Math.min(...l.map((r) => r.left)), x1 = Math.max(...l.map((r) => r.right)), y0 = Math.min(...l.map((r) => r.top)), y1 = Math.max(...l.map((r) => r.bottom)); return { x: (x0 + x1) / 2 - o.left, y: (y0 + y1) / 2 - o.top, w: x1 - x0, h: y1 - y0, box: spot(t) };
  }

  // ---------- the door ----------
  const box = (l) => { l = l.map((e) => e.getBoundingClientRect()).filter((r) => r.width); if (!l.length) return null; const x = Math.min(...l.map((r) => r.left)), y = Math.min(...l.map((r) => r.top)); return { left: x, top: y, w: Math.max(...l.map((r) => r.right)) - x, h: Math.max(...l.map((r) => r.bottom)) - y }; };
  /** A cover may still be leaning and springing back from the press: its pose is held for the browser's picture, and let go (upright) when we are back. */
  let posed = null;
  function pose(c) { if (!c) return; const s = getComputedStyle(c), k = s.scale, r = s.rotate; posed = c; c.style.transition = 'none'; c.style.scale = k; c.style.rotate = r; }
  function free() { const c = posed; if (!c) return; posed = null; c.style.scale = c.style.rotate = ''; c.querySelectorAll('.down').forEach((x) => x.classList.remove('down')); void c.offsetWidth; c.style.transition = ''; }
  /** What can be seen of a cover: its own edge, its title, the top of its window. */
  function look(el) {
    const i = el.querySelector('.in'), a = el.getBoundingClientRect(), r = i ? i.getBoundingClientRect() : a, left = Math.max(a.left, r.left), top = Math.max(a.top, r.top), show = i && (!el.matches('.lamp') || el.querySelector('.lamp-v.on'));
    return { left, top, w: Math.min(a.right, r.right) - left, h: Math.min(a.bottom, r.bottom) - top, ink: show ? box([...el.querySelectorAll('.ln')]) : null, win: show ? el.querySelector('.win, .ph').getBoundingClientRect().top - top : 0 };
  }
  addEventListener('click', (e) => {
    let a = e.target.closest?.('a.cov, .lamp, .tell-a'); if (!a || reduce.matches || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; if (going) plain(going);
    if (a.matches('.tell-a')) a = document.querySelector('.lamp.on'); const s = a && slug(a.href); if (s) { door = a; dot.on = true; clearTimeout(timer); timer = setTimeout(() => { door = null; dot.on = false; }, 9000); /* covers and letters hold still from here on */ note(s, { kind: 'door', p: location.pathname, lamp: a.matches('.lamp'), at: Date.now(), ...look(a) }); }
  });
  /** m: the cover as it was seen; title: the letters of the page's title, in the window. The page's edge, picture and title all follow one number. */
  function swing(back, m, title) {
    const [W, H, V] = view(), down = Math.max(0, Math.round(H - innerHeight)), M = 24, T = back ? SHUT : DOOR, N = 90, ease = back ? bez(0.45, 0, 0.15, 1) : bez(0.32, 0, 0.12, 1);
    for (const [k, v] of Object.entries({ w: V, h: H, m: M, v: W })) root.style.setProperty('--dot-' + k, v + 'px');
    const top = m.top + down, g = title && m.ink && place('name', title.box), z0 = Math.max(m.w / W, m.h / H), edge = [], page = [], name = [], old = [], win = [], cx = m.left + m.w / 2 - V / 2, cy = top + m.h / 2 - H / 2;
    const frame = !back && document.querySelector('.top-w'), rise = frame ? m.win / z0 - (frame.getBoundingClientRect().top + down) : 0;
    for (let i = 0; i <= N; i++) {
      const t = i / N, e = ease(t), u = back ? 1 - e : e, x = mix(m.left, 0, u), y = mix(top, 0, u), w = mix(m.w, W, u), h = mix(m.h, H, u), gx = x - u * M, gy = y - u * M, sx = (w + 2 * u * M) / (W + 2 * M), sy = (h + 2 * u * M) / (H + 2 * M), z = Math.max(w / W, h / H), s = mix(1, 1.07, u);
      edge.push({ transform: `translate(${gx.toFixed(2)}px, ${gy.toFixed(2)}px) scale(${sx.toFixed(5)}, ${sy.toFixed(5)})`, opacity: (back ? soft(0, 0.13, u) : Math.max(0.01, soft(0, 0.07, t))).toFixed(3) });
      page.push({ transform: `translate(${((x - gx) / sx).toFixed(2)}px, ${((y - gy) / sy).toFixed(2)}px) scale(${(z / sx).toFixed(5)}, ${(z / sy).toFixed(5)})`, });
      old.push({ transform: `translate(${((1 - s) * cx).toFixed(2)}px, ${((1 - s) * cy).toFixed(2)}px) scale(${s.toFixed(4)})`, opacity: (1 - 0.85 * soft(0.05, 0.9, u)).toFixed(3) });
      win.push({ translate: `0 ${(rise * (1 - u)).toFixed(2)}px` });
      if (g) { const kx = mix(m.ink.w / title.w, 1, u), ky = mix(m.ink.h / title.h, 1, u), X = mix(m.ink.left + m.ink.w / 2, g.left + title.x, u), Y = mix(m.ink.top + down + m.ink.h / 2, g.top + title.y, u); name.push({ transform: `translate(${(X - g.w / 2 - kx * (title.x - g.w / 2)).toFixed(2)}px, ${(Y - g.h / 2 - ky * (title.y - g.h / 2)).toFixed(2)}px) scale(${kx.toFixed(5)}, ${ky.toFixed(5)})` }); }
    }
    const parts = [], go = (el, frames, o) => { const x = el.animate(frames, { duration: T, fill: 'both', ...o }); x.pause(); parts.push(x); }, move = (what, frames) => go(root, frames, { pseudoElement: `::view-transition-${what}` });
    move('group(page)', edge); move((back ? 'old' : 'new') + '(page)', page); move('group(root)', old); if (g) move('group(name)', name); else if (title) move('group(name)', [{ opacity: back ? 1 : 0 }, { opacity: back ? 0 : 1, offset: 0.4 }, { opacity: back ? 0 : 1 }]);
    if (frame) { go(frame, win, { fill: 'backwards' }); go(root, [{ opacity: 1 }, { opacity: 1 }], { duration: T + 260, pseudoElement: '::view-transition-image-pair(root)' }); }
    // All parts stand ready for a few pictures, so that the browser has them painted; then they leave together
    let n = 5; return new Promise((ok) => { const f = () => { if (--n) return requestAnimationFrame(f); parts.forEach((x) => x.play()); ok(); }; requestAnimationFrame(f); });
  }

  // ---------- any other way ----------
  const path = (u) => { try { return new URL(u).pathname.replace(/(.)\/$/, '$1'); } catch { return ''; } };
  /** Names for what both pages have. They are only there while the browser takes its pictures, so the dot and the door never meet them. */
  const both = (on, other) => { root.classList.toggle('keep', on); const d = document.querySelector('.dare'); if (d) d.style.viewTransitionName = on && other === '/type' ? 'wall' : ''; };
  const deep = (u) => { const p = path(u); return p === '/' ? 0 : p === '/projects' ? 1 : 2; };
  /** back: towards the front page, or with the browser's own button to an earlier page. */
  const turn = (a) => a && (a.navigationType === 'traverse' ? a.entry.index < (a.from?.index ?? 0) : deep(a.entry.url) < deep(a.from?.url));

  // ---------- leaving ----------
  addEventListener('pageswap', (e) => {
    clearTimeout(timer); dot.on = false; if (going) { dot.on = true; if (e.viewTransition) going.querySelectorAll('i')[1].style.viewTransitionName = 'dot'; return; }
    if (door) { const s = slug(door.href), m = note(s); if (m && e.viewTransition) { dot.on = true; pose(door.closest('.cell')); note(s, { ...m, at: Date.now(), ...look(door) }); } door = null; return; }
    const here = slug(location.href), m = here && note(here), to = e.activation?.entry?.url;
    if (e.viewTransition && m && to && new URL(to).pathname === m.p && e.activation.navigationType === 'traverse') { // back to where it came from
      dot.on = true; const t = ink(); root.classList.add('dot-page'); if (t) root.classList.add('dot-name'); note('back', { ...m, slug: here, title: t, at: Date.now() });
    } else if (e.viewTransition) { both(true, path(to)); root.classList.toggle('way-back', !!turn(e.activation)); }
  });

  // ---------- arriving ----------
  /** Somebody who scrolls does not want to wait: straight to the page. (Not at once: a touchpad still rolls on from the page before.) */
  function hurry(vt) { const t = performance.now(), go = () => { if (performance.now() - t > 350) vt.skipTransition(); }, all = ['wheel', 'touchmove', 'keydown']; all.forEach((k) => addEventListener(k, go, { passive: true })); return () => all.forEach((k) => removeEventListener(k, go)); }
  addEventListener('pagereveal', (e) => {
    root.classList.remove('dot-page', 'dot-name', 'dot-grow', 'dot-door'); dot.on = false; door = null; free(); const vt = e.viewTransition, here = slug(location.href), old = going, now = (m) => vt && m && Date.now() - m.at < 12000 && m, m = now(here && note(here)), b = now(note('back')); going = null; note('back', null);
    const back = b && b.p === location.pathname && b, a = back && (b.kind === 'dot' ? [names()[b.i]] : [...document.querySelectorAll(b.lamp ? '.lamp' : 'a.cov')]).find((x) => x && slug(x.href) === b.slug && sees(x));
    if (old && old !== a) plain(old);
    if (a) { // the page closes into what it came from
      dot.on = true; const calm = hurry(vt), done = () => { calm(); dot.on = false; root.classList.remove('dotting', 'dot-door'); };
      root.style.setProperty('--dot-c', getComputedStyle(a).getPropertyValue('--c')); root.classList.add('dotting');
      if (b.kind === 'door') { if (a.dataset.c) root.style.setProperty('--dot-c', a.dataset.c); root.classList.add('dot-door'); vt.ready.then(() => swing(true, look(a), b.title)).catch(() => {}); dot.over = vt.finished.then(done, done); return; }
      if (!a.classList.contains('dot')) fold(a).catch(() => {}); a.getAnimations({ subtree: true }).forEach((x) => { if (x.effect.getTiming().iterations === Infinity) x.cancel(); else x.finish(); });
      const seed = a.querySelectorAll('i')[1]; seed.style.viewTransitionName = 'dot';
      vt.ready.then(() => run(true, b.title, { ...b, ...spot(seed) })).catch(() => {}); dot.over = vt.finished.then(done, done).then(() => { seed.style.viewTransitionName = ''; return fold(a, true); }).then(() => plain(a), () => plain(a));
    } else if (m) { // the page opens
      dot.on = true; note(here, { ...m, at: 0 }); root.style.removeProperty('--dot-c'); root.classList.add('dotting', 'dot-page', 'dot-name', 'dot-wait', 'dot-set'); if (m.kind === 'door') root.classList.add('dot-door');
      const calm = hurry(vt), done = () => { calm(); dot.on = false; root.classList.remove('dotting', 'dot-page', 'dot-name', 'dot-wait'); };
      vt.ready.then(async () => {
        const hold = root.animate([{ opacity: 1 }, { opacity: 1 }], { duration: 700, pseudoElement: '::view-transition-image-pair(root)' });
        const wait = (ms) => new Promise((r) => setTimeout(r, ms)), film = document.querySelector('.top-w video'), pic = film && Object.assign(new Image(), { src: film.poster });
        await Promise.race([Promise.all([set, pic?.decode().catch(() => {})]), wait(m.kind === 'door' ? 220 : 500)]); if (!dot.on) return; const grow = () => root.classList.replace('dot-wait', 'dot-grow'); if (m.kind === 'door') { const go = swing(false, m, ink()); root.classList.add('dot-set-up'); await go; root.classList.remove('dot-set-up'); } else run(false, ink(), m); grow(); hold.cancel();
      }).catch(done);
      dot.over = vt.finished.then(done, done);
    } else if (vt) { // any other way
      const a = window.navigation?.activation, calm = hurry(vt), done = () => { calm(); both(false); root.classList.remove('way-back'); }; both(true, path(a?.from?.url)); root.classList.toggle('way-back', !!turn(a)); vt.finished.then(done, done);
    } else { both(false); root.classList.remove('way-back'); }
  });

  // ---------- browsers without transitions between documents ----------
  function burst(a, seed) {
    const r = seed.getBoundingClientRect(), D = Math.ceil(Math.hypot(innerWidth, innerHeight) * 1.2), at = way(innerWidth, innerHeight, { x: r.x + r.width / 2, y: r.y + r.height / 2, d: r.width }), ease = bez(0.6, 0, 0.3, 1), ball = Object.assign(document.createElement('div'), { className: 'dot-ball' });
    ball.style.cssText = `width:${D}px;height:${D}px;background:${getComputedStyle(a).getPropertyValue('--c')}`; document.body.append(ball); note(slug(a.href), null);
    ball.animate(Array.from({ length: 61 }, (_, i) => { const p = at(ease(i / 60)); return { transform: `translate(${(p.x - D / 2).toFixed(2)}px, ${(p.y - D / 2).toFixed(2)}px) scale(${p.k.toFixed(5)})` }; }), { duration: 800, fill: 'both' }).finished.then(() => { location.href = a.href; });
    addEventListener('pageshow', (e) => { if (e.persisted) { ball.parentNode?.removeChild(ball); plain(a); } });
  }
})();
