// The page's side of the dark room: links that lie on the letters, the film of an opened letter, and the word to
// js/room-worker.js, which draws everything in its own thread. Nothing here runs per picture.
import { metrics, ink, setCover } from './type.js';
import { measure, place, N, WORD } from './room-layout.js';
const LATE = 1300;
const lin = (hex) => [1, 3, 5].map((k) => (parseInt(hex.slice(k, k + 2), 16) / 255) ** 2);

export function room(hero) {
  const canvas = hero.querySelector('canvas'), links = [...hero.querySelectorAll('.lamp')], say = hero.querySelector('.say'), about = hero.querySelector('.tell'), pause = hero.querySelector('.pause');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, thrifty = reduce || navigator.connection?.saveData;
  const lamps = links.map((a, i) => ({ a, ch: WORD[i], t: a.querySelector('.lamp-t'), slug: a.dataset.slug }));
  let g, active = -1, drawn = false, thread = null, visible = true, hands = false, turn = -1, timer = 0, filmAt = 0, later = 0;
  const tell = (m, move) => thread?.postMessage(m, move);

  // ---------- the links stand where the letters will come to rest ----------
  function stand() {
    place(g, lamps, lamps.map((_, i) => (i === active ? 1 : 0)));
    lamps.forEach((l, i) => {
      const s = l.a.style; s.transform = `translate(${(l.x * g.S).toFixed(1)}px, ${(g.orgY - (l.y + 1) * g.S).toFixed(1)}px)`; s.width = (l.w * g.S).toFixed(1) + 'px'; s.height = g.S.toFixed(1) + 'px'; if (l.v) dress(l);
      if (drawn) return; // without a graphics card the letters are text
      l.t.style.fontSize = g.S.toFixed(1) + 'px'; l.t.style.fontVariationSettings = `"wdth" ${l.k.toFixed(2)}`; l.t.style.transform = `scaleX(${(l.w / ink(l.ch, l.k)).toFixed(4)}) translateX(${(-metrics(l.ch, l.k)[1] * g.S).toFixed(2)}px)`; l.t.style.opacity = i === active ? 0 : 1; s.setProperty('--show', i === active ? 1 : 0);
    });
  }
  /** The opened letter wears the project's real cover: its own type, and the original film played directly, never a copy of it. */
  function dress(l) { l.v.style.width = (1.6 * g.S).toFixed(1) + 'px'; l.v.style.marginLeft = (-0.8 * g.S).toFixed(1) + 'px'; setCover(l.v, 1.6 * g.S, g.S, g.S * 0.045); }
  function cover(l) {
    const from = document.querySelector(`.rows .cov[data-slug="${l.slug}"] .in`); if (!from) return;
    const c = from.cloneNode(true); c.style.cssText = ''; c.querySelectorAll('.ti, .ln').forEach((e) => e.removeAttribute('style')); l.v = document.createElement('span'); l.v.className = 'lamp-v'; l.v.setAttribute('aria-hidden', 'true'); l.v.append(c); l.a.append(l.v);
    l.films = [...l.v.querySelectorAll('video')]; l.films.forEach((v) => { v.muted = true; v.preload = 'auto'; }); dress(l);
  }
  const still = (l) => l.films.forEach((v) => v.pause()), roll = (l) => Promise.all(l.films.map((v) => v.play().catch(() => {})));
  function wake() { clearTimeout(later); later = setTimeout(() => { if (window.dot?.on) return wake(); const now = () => { if (!about.matches(':hover')) open(links.findIndex((a) => a.matches(':hover'))); }; now(); addEventListener('pointermove', now, { once: true }); }, 120); }
  addEventListener('pageshow', (e) => { if (e.persisted && hands) wake(); });
  function open(i) {
    if (window.dot?.on) return wake(); // a page is opening out of a letter, or closing into it
    if (i === active) return; clearTimeout(filmAt);
    const old = lamps[active]; if (old?.v) { old.v.classList.remove('on'); setTimeout(() => { if (!old.v.classList.contains('on')) still(old); }, 200); }
    active = i; links.forEach((a, k) => a.classList.toggle('on', k === i)); hero.classList.toggle('opened', i >= 0); stand(); tell({ type: 'open', i });
    if (i >= 0) {
      const d = links[i].dataset, l = lamps[i]; about.querySelector('.tell-n').textContent = d.name; about.querySelector('.tell-l').textContent = d.line; about.querySelector('.tell-a').href = links[i].href; hero.style.setProperty('--c', d.c);
      // It is laid over the drawn one once the letter has opened
      if (!thrifty) {
        if (!l.v) cover(l);
        if (l.v) filmAt = setTimeout(() => roll(l).then(() => { if (active === i) l.v.classList.add('on'); }), 600);
      }
    }
    say.toggleAttribute('inert', i >= 0); about.toggleAttribute('inert', i < 0);
  }

  // ---------- hands ----------
  let leaving = 0; const leave = () => { clearTimeout(leaving); leaving = setTimeout(() => { if (!about.matches(':hover') && !links.some((a) => a.matches(':hover'))) open(-1); }, 520); }; // long enough to reach the button below
  const stop = () => { hands = true; clearTimeout(timer); pause?.remove(); };
  links.forEach((a, i) => {
    a.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { stop(); open(i); } });
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) { stop(); open(i); } });
    let shown = false, finger = false; // a finger opens first and follows the link with its second tap
    a.addEventListener('pointerdown', (e) => { finger = e.pointerType === 'touch'; shown = active === i && hands; });
    a.addEventListener('click', (e) => { if (finger && !shown) { e.preventDefault(); stop(); open(i); } });
  });
  hero.querySelector('.lamps').addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch' && !about.contains(e.relatedTarget)) leave(); });
  about.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') leave(); }); about.addEventListener('pointerenter', () => clearTimeout(leaving));
  hero.addEventListener('focusout', (e) => { if (!hero.contains(e.relatedTarget) && hands) open(-1); });
  pause?.addEventListener('click', () => { stop(); open(-1); });
  let last = 0; const at = (e, drop) => tell({ type: 'move', x: e.clientX, y: e.clientY + scrollY, drop });
  if (!reduce) { hero.addEventListener('pointermove', (e) => { const now = performance.now(), d = now - last > 170; if (d) last = now; at(e, d ? 0.55 : 0); }, { passive: true }); hero.addEventListener('pointerdown', (e) => at(e, 1.6), { passive: true }); }
  // Left alone, the room shows its six doors by itself
  const next = (ms) => { clearTimeout(timer); if (!hands && !reduce) timer = setTimeout(() => { if (!visible || document.hidden) return next(1500); if (active < 0) { turn = (turn + 1) % N; open(turn); next(4200); } else { open(-1); next(1300); } }, ms); };

  // ---------- start ----------
  const fit = () => { g = measure(hero.clientWidth, hero.clientHeight); stand(); tell({ type: 'size', W: g.W, H: g.H, dpr: devicePixelRatio || 1 }); };
  links.forEach((a) => a.style.setProperty('--cover', `url(${a.dataset.cover})`)); fit(); hero.classList.add('lit'); next(4200);
  if (canvas.transferControlToOffscreen && window.Worker) try {
    const url = (u) => new URL(u, location.href).href, off = canvas.transferControlToOffscreen(); hero.classList.add('wait'); setTimeout(() => hero.classList.remove('wait'), LATE); // too slow: plain letters now, water when it is there
    thread = new Worker(new URL('./room-worker.js' + new URL(import.meta.url).search, import.meta.url), { type: 'module' });
    const plain = () => { thread = null; drawn = false; hero.classList.remove('gl', 'wait'); stand(); };
    thread.onmessage = ({ data }) => { if (data === 'ready') { drawn = true; hero.classList.add('gl'); hero.classList.remove('wait'); if (active >= 0) tell({ type: 'open', i: active }); } else plain(); };
    thread.onerror = plain;
    thread.postMessage({ type: 'start', canvas: off, sdf: url(hero.dataset.sdf), reduce, W: g.W, H: g.H, dpr: devicePixelRatio || 1, late: Date.now() + LATE - 60, lamps: links.map((a) => ({ c: lin(a.dataset.c), poster: url(a.dataset.cover) })) }, [off]);
  } catch { thread = null; hero.classList.remove('wait'); }
  new ResizeObserver(() => { if (hero.clientWidth !== g.W || hero.clientHeight !== g.H) fit(); }).observe(hero);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; tell({ type: 'visible', on: visible }); const l = lamps[active]; if (l?.v) visible ? roll(l) : still(l); }).observe(hero);
  hero.room = { open, lamps, hands: stop }; // for making pictures of the room by hand
}
