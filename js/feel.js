// The touch of every button: it sinks the moment it is held and springs back; the hover colour comes in as a drop from the pointer and drains where it leaves.
const PRESS = 'button, .btn, .dare, .tell-a, .tech dd a, .cov, .more, .foot-mail', INK = '.btn, .dare, .tell-a, .filter button, .lyrics-controls button, .go, .tap, form button';
const near = (e, s) => e.target.closest?.(s);

/** A round drop at x, y, just large enough to fill the button from there. */
function drop(el, i, x, y) { const w = el.offsetWidth, h = el.offsetHeight, r = Math.ceil(Math.hypot(Math.max(x, w - x), Math.max(y, h - y))) + 1; i.style.cssText = `left:${(x - r).toFixed(1)}px;top:${(y - r).toFixed(1)}px;width:${2 * r}px;height:${2 * r}px`; }
function ink(el, cls = '') { let i = [...el.children].find((c) => c.className === 'ink' + cls); if (!i) { i = Object.assign(document.createElement('i'), { className: 'ink' + cls }); i.setAttribute('aria-hidden', 'true'); el.append(i); el.classList.add('inky'); } return i; }
const at = (el, e) => { const r = el.getBoundingClientRect(), k = el.offsetWidth / r.width || 1; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
const since = new WeakMap();
function wet(el, e) { if (el.classList.contains('hot') || el.disabled) return; const i = ink(el); if (getComputedStyle(i).scale === '0') drop(el, i, ...at(el, e)); void i.offsetWidth; since.set(el, performance.now()); el.classList.add('hot'); }
function dry(el, e) { if (!el.classList.contains('hot')) return; if (performance.now() - since.get(el) > 480) { const [x, y] = at(el, e); drop(el, ink(el), Math.max(0, Math.min(el.offsetWidth, x)), Math.max(0, Math.min(el.offsetHeight, y))); } el.classList.remove('hot'); }

addEventListener('pointerover', (e) => { const el = e.pointerType !== 'touch' && near(e, INK); if (el && !el.contains(e.relatedTarget)) wet(el, e); });
addEventListener('pointerout', (e) => { const el = e.pointerType !== 'touch' && near(e, INK); if (el && !el.contains(e.relatedTarget)) dry(el, e); });

let held = null, when = 0;
addEventListener('pointerdown', (e) => { if (e.button) return; const el = near(e, PRESS); if (!el || el.disabled) return; held = el; when = performance.now(); el.classList.add('down'); if (e.pointerType === 'touch' && el.matches(INK)) wet(el, e); }, { passive: true });
// Even the quickest tap is seen to sink
const let_go = (e) => { const el = held; if (!el) return; held = null; setTimeout(() => { el.classList.remove('down'); if (e.pointerType === 'touch') el.classList.remove('hot'); }, Math.max(0, 120 - (performance.now() - when))); };
addEventListener('pointerup', let_go, { passive: true }); addEventListener('pointercancel', let_go, { passive: true }); addEventListener('dragstart', let_go);
addEventListener('pageshow', (e) => { if (e.persisted) document.querySelectorAll('.down, .hot').forEach((x) => x.classList.remove('down', 'hot')); });

/** Buttons that stay chosen: the white comes out of the click and stays. */
document.querySelectorAll('.filter button[aria-pressed]').forEach((b) => { const i = ink(b, ' on'); drop(b, i, b.offsetWidth / 2, b.offsetHeight / 2); b.addEventListener('click', (e) => { if (b.getAttribute('aria-pressed') !== 'true') { drop(b, i, ...(e.detail ? at(b, e) : [b.offsetWidth / 2, b.offsetHeight / 2])); void i.offsetWidth; } }, true); });
document.querySelectorAll('.nav nav a, .nav-y, .foot-r nav a, .now-b, .pause, .lyrics-more, header > a, #again').forEach((a) => a.classList.add('draw'));
