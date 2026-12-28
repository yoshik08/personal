// Letters that change their width by the font's own width axis (25 to 151), not by squashing. In the font "Full" one em is the height of a capital letter.
// widths.js knows every letter's width at eleven stops, so nothing here ever has to measure the page.
import { AT, G } from './widths.js';

const FALL = G.n;
const LAST = AT.length - 1;
export const MIN = AT[0], MAX = AT[LAST];

/** Where a width sits between two stops: [stop, share of the next one]. */
function stop(w) {
  let i = 0;
  while (i < LAST - 1 && w > AT[i + 1]) i++;
  return [i, Math.min(1, Math.max(0, (w - AT[i]) / (AT[i + 1] - AT[i])))];
}
const at = (row, k, i, f) => row[i][k] + (row[i + 1][k] - row[i][k]) * f;

/** Advance, air on the left, air on the right of one letter, in capital heights. */
export function metrics(ch, w) {
  const [i, f] = stop(w);
  const row = G[ch] || FALL;
  return [at(row, 0, i, f), at(row, 1, i, f), at(row, 2, i, f)];
}

/** Width of the ink of a line, in capital heights. */
export function ink(text, w) {
  const [i, f] = stop(w);
  let sum = 0;
  for (const ch of text) sum += at(G[ch] || FALL, 0, i, f);
  return sum - at(G[text[0]] || FALL, 1, i, f) - at(G[text[text.length - 1]] || FALL, 2, i, f);
}

/** The width axis that makes a line `ratio` capital heights wide, and the little rest that has to be scaled. */
export function solve(text, ratio) {
  let lo = MIN, hi = MAX;
  if (ink(text, lo) >= ratio) hi = lo;
  else if (ink(text, hi) <= ratio) lo = hi;
  else for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (ink(text, m) > ratio) hi = m; else lo = m; }
  const w = (lo + hi) / 2;
  return { w, sx: ratio / ink(text, w) };
}

/** Sets one line: exactly `width` wide, capitals exactly `height` tall. */
export function setLine(el, text, width, height) {
  const { w, sx } = solve(text, width / height);
  const lsb = metrics(text[0], w)[1] * height * sx;
  el.style.fontVariationSettings = `"wdth" ${w.toFixed(2)}`;
  el.style.transform = `translateX(${(-lsb).toFixed(2)}px) scaleX(${sx.toFixed(4)})`;
}

/** A title of one or more lines, <span class="ln"> each, in a box of width x height. */
export function setTitle(box, width, height) {
  const lines = box._lines || (box._lines = [...box.querySelectorAll('.ln')].map((el) => ({ el, text: el.textContent })));
  const gap = lines.length > 1 ? height * 0.075 : 0;
  const h = (height - gap * (lines.length - 1)) / lines.length;
  box.style.setProperty('--h', h.toFixed(2) + 'px');
  box.style.setProperty('--gap', gap.toFixed(2) + 'px');
  // Never stretched to fill: a comfortable width, and room to lean into while somebody points at the cover (site.css does that)
  for (const { el, text } of lines) {
    const w = Math.min(108, solve(text, width / h).w);
    el.style.fontVariationSettings = `"wdth" ${w.toFixed(1)}`; el.style.setProperty('--x', `${(-metrics(text[0], w)[1] * h).toFixed(2)}px`);
    el.style.setProperty('--sq', Math.min(1, width / h / ink(text, w)).toFixed(4)); // how much it has to give when a neighbour takes its room
  }
}

/** A cover: the title fills the upper part, the window hangs below it. Everything follows from width and height. */
export function setCover(cov, w, h, pad = Math.round(Math.min(24, Math.max(14, h * 0.048))), narrow = w) {
  const t = h * (cov.querySelectorAll('.ln').length > 1 ? 0.25 : 0.145);
  cov.style.setProperty('--pad', pad + 'px');
  cov.style.setProperty('--t', (pad * 2 + t).toFixed(1) + 'px');
  setTitle(cov.querySelector('.ti'), narrow - 2 * pad, t);
  cov.classList.add('fit');
}

/** A line whose letters give way to the pointer: letters near it grow wide, the others make room, the line stays full.
 *  Every letter becomes a span; the line keeps its text for screen readers through aria-label on the parent. */
export class Living {
  constructor(el, text, { gain = 1.5, reach = 0.16 } = {}) {
    this.el = el; this.text = text; this.gain = gain; this.reach = reach;
    el.textContent = '';
    this.spans = [...text].map((ch) => {
      const s = document.createElement('span');
      s.textContent = ch === ' ' ? '\u00a0' : ch;
      s.className = 'lt';
      el.append(s);
      return s;
    });
    this.x = 0.5; this.on = 0; this.goal = 0; this.gx = 0.5; this.raf = 0; this.last = 0;
  }
  /** The line is as wide as it reads well, never wider. */
  size(width, height) { this.width = Math.min(width, ink(this.text, 108) * height); this.height = height; this.draw(); }
  draw() {
    const { text, spans, width, height } = this;
    if (!width) return;
    const n = text.length;
    const ratio = width / height;
    // How much each letter wants to be wider than the rest
    const want = [];
    for (let i = 0; i < n; i++) {
      const d = ((i + 0.5) / n - this.x) / this.reach;
      want.push(this.on * this.gain * Math.exp(-d * d));
    }
    const span = MAX - MIN;
    const width_ = (base) => {
      let sum = 0;
      for (let i = 0; i < n; i++) {
        const m = metrics(text[i], Math.min(MAX, Math.max(MIN, base + want[i] * span * 0.5)));
        sum += m[0] - (i ? 0 : m[1]) - (i === n - 1 ? m[2] : 0);
      }
      return sum;
    };
    let lo = MIN - span, hi = MAX;
    for (let k = 0; k < 15; k++) { const m = (lo + hi) / 2; if (width_(m) > ratio) hi = m; else lo = m; }
    const base = (lo + hi) / 2;
    const sx = ratio / width_(base);
    let x = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.min(MAX, Math.max(MIN, base + want[i] * span * 0.5));
      const m = metrics(text[i], w);
      if (!i) x = -m[1];
      spans[i].style.fontVariationSettings = `"wdth" ${w.toFixed(1)}`;
      spans[i].style.transform = `translateX(${(x * height * sx).toFixed(2)}px) scaleX(${sx.toFixed(4)})`;
      x += m[0];
    }
  }
  /** Letters come up from below their own line, one after another. */
  rise() { this.el.classList.add('up'); this.spans.forEach((s, i) => { s.style.setProperty('--i', i); }); }
  /** Follow a pointer anywhere over `area`. */
  follow(area) {
    const run = (t) => {
      const dt = Math.min(0.05, (t - (this.last || t)) / 1000); this.last = t;
      const k = 1 - Math.exp(-dt * 11);
      this.x += (this.gx - this.x) * k;
      this.on += (this.goal - this.on) * (1 - Math.exp(-dt * 7));
      this.draw();
      if (Math.abs(this.gx - this.x) > 0.0008 || Math.abs(this.goal - this.on) > 0.004) this.raf = requestAnimationFrame(run);
      else { this.on = this.goal; this.raf = 0; this.last = 0; this.draw(); }
    };
    const go = () => { if (!this.raf) this.raf = requestAnimationFrame(run); };
    area.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = this.el.getBoundingClientRect();
      this.gx = Math.min(1.1, Math.max(-0.1, (e.clientX - r.left) / (this.width || r.width)));
      if (!this.goal && this.on < 0.02) this.x = this.gx;
      this.goal = 1; go();
    }, { passive: true });
    area.addEventListener('pointerleave', () => { this.goal = 0; go(); });
  }
}
